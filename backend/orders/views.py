from datetime import timedelta
from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from users.permissions import IsAdminOrReadOnly, IsDistributorAdmin
from audit.models import AuditLog
from .models import Product, CartItem, Order, OrderItem, Invoice
from .serializers import ProductSerializer, CartItemSerializer, OrderSerializer, InvoiceSerializer

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all().order_by('sku')
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]

    def perform_create(self, serializer):
        product = serializer.save()
        AuditLog.objects.create(
            actor=self.request.user,
            action='PRODUCT_CREATED',
            entity_type='Product',
            entity_id=str(product.id),
            details={'sku': product.sku, 'stock_qty': product.stock_qty}
        )

    def perform_update(self, serializer):
        old_stock = serializer.instance.stock_qty
        product = serializer.save()
        AuditLog.objects.create(
            actor=self.request.user,
            action='PRODUCT_UPDATED',
            entity_type='Product',
            entity_id=str(product.id),
            details={'sku': product.sku, 'old_stock': old_stock, 'new_stock': product.stock_qty}
        )


class CartViewSet(viewsets.ModelViewSet):
    serializer_class = CartItemSerializer

    def get_queryset(self):
        return CartItem.objects.filter(buyer=self.request.user).select_related('product')

    def create(self, request, *args, **kwargs):
        product_id = request.data.get('product')
        quantity = int(request.data.get('quantity', 1))
        existing = CartItem.objects.filter(buyer=request.user, product_id=product_id).first()
        if existing:
            serializer = self.get_serializer(existing, data={'quantity': quantity}, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(buyer=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer

    def get_queryset(self):
        qs = Order.objects.prefetch_related('items__product').select_related('buyer', 'invoice').order_by('-created_at')
        if self.request.user.role == 'ADMIN':
            return qs
        return qs.filter(buyer=self.request.user)

    @action(detail=False, methods=['post'], url_path='checkout')
    def checkout(self, request):
        shipping_address = request.data.get('shipping_address', '').strip()
        notes = request.data.get('notes', '')
        if not shipping_address:
            return Response({'error': 'Shipping address is required.'}, status=status.HTTP_400_BAD_REQUEST)

        cart_items = list(CartItem.objects.filter(buyer=request.user).select_related('product'))
        if not cart_items:
            return Response({'error': 'Cart is empty.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            with transaction.atomic():
                # Lock product rows to prevent concurrent overselling
                product_ids = [item.product_id for item in cart_items]
                locked_products = {
                    p.id: p for p in Product.objects.select_for_update().filter(id__in=product_ids)
                }

                subtotal = Decimal('0.00')
                for item in cart_items:
                    prod = locked_products[item.product_id]
                    if not prod.is_active:
                        raise ValueError(f"Product {prod.sku} is no longer available.")
                    if item.quantity < prod.min_order_qty:
                        raise ValueError(f"{prod.name} requires minimum {prod.min_order_qty} units.")
                    if item.quantity > prod.stock_qty:
                        raise ValueError(f"Insufficient stock for {prod.name}. Available: {prod.stock_qty}")
                    subtotal += prod.unit_price * item.quantity

                tax_amount = (subtotal * Decimal('0.18')).quantize(Decimal('0.01'))  # 18% GST
                total_amount = subtotal + tax_amount

                order = Order.objects.create(
                    buyer=request.user,
                    subtotal=subtotal,
                    tax_amount=tax_amount,
                    total_amount=total_amount,
                    shipping_address=shipping_address,
                    notes=notes,
                )

                for item in cart_items:
                    prod = locked_products[item.product_id]
                    OrderItem.objects.create(
                        order=order,
                        product=prod,
                        quantity=item.quantity,
                        unit_price=prod.unit_price,
                        line_total=prod.unit_price * item.quantity,
                    )
                    prod.stock_qty -= item.quantity
                    prod.save(update_fields=['stock_qty', 'updated_at'])

                invoice = Invoice.objects.create(
                    order=order,
                    due_date=(timezone.now() + timedelta(days=30)).date(),
                )

                CartItem.objects.filter(buyer=request.user).delete()

                AuditLog.objects.create(
                    actor=request.user,
                    action='ORDER_CREATED',
                    entity_type='Order',
                    entity_id=order.order_number,
                    details={'total_amount': str(total_amount), 'invoice': invoice.invoice_number}
                )

            return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

        except ValueError as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['patch'], url_path='status', permission_classes=[IsDistributorAdmin])
    def update_status(self, request, pk=None):
        order = self.get_object()
        new_status = request.data.get('status')
        valid_statuses = [choice[0] for choice in Order.Status.choices]
        if new_status not in valid_statuses:
            return Response({'error': f'Invalid status. Choose from {valid_statuses}'}, status=status.HTTP_400_BAD_REQUEST)

        old_status = order.status
        if old_status == 'CANCELLED':
            return Response({'error': 'Cancelled orders cannot be modified.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            if new_status == 'CANCELLED' and old_status != 'CANCELLED':
                for item in order.items.select_related('product'):
                    prod = Product.objects.select_for_update().get(id=item.product_id)
                    prod.stock_qty += item.quantity
                    prod.save(update_fields=['stock_qty', 'updated_at'])

            order.status = new_status
            order.save(update_fields=['status', 'updated_at'])

            AuditLog.objects.create(
                actor=request.user,
                action='ORDER_STATUS_UPDATED',
                entity_type='Order',
                entity_id=order.order_number,
                details={'from': old_status, 'to': new_status}
            )

        return Response(OrderSerializer(order).data)


class InvoiceViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = InvoiceSerializer

    def get_queryset(self):
        qs = Invoice.objects.select_related('order__buyer').order_by('-issued_at')
        if self.request.user.role == 'ADMIN':
            return qs
        return qs.filter(order__buyer=self.request.user)

    @action(detail=True, methods=['patch'], url_path='mark-paid', permission_classes=[IsDistributorAdmin])
    def mark_paid(self, request, pk=None):
        invoice = self.get_object()
        invoice.payment_status = Invoice.PaymentStatus.PAID
        invoice.save(update_fields=['payment_status'])
        AuditLog.objects.create(
            actor=request.user,
            action='INVOICE_MARKED_PAID',
            entity_type='Invoice',
            entity_id=invoice.invoice_number,
            details={'order': invoice.order.order_number}
        )
        return Response(InvoiceSerializer(invoice).data)