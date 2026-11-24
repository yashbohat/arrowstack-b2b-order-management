from rest_framework import serializers
from .models import Product, CartItem, Order, OrderItem, Invoice

class ProductSerializer(serializers.ModelSerializer):
    stock_status = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = [
            'id', 'sku', 'name', 'category', 'description',
            'unit_price', 'min_order_qty', 'stock_qty', 'stock_status', 'is_active', 'updated_at'
        ]

class CartItemSerializer(serializers.ModelSerializer):
    product_detail = ProductSerializer(source='product', read_only=True)
    line_total = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ['id', 'product', 'product_detail', 'quantity', 'line_total']

    def get_line_total(self, obj):
        return obj.product.unit_price * obj.quantity

    def validate(self, attrs):
        product = attrs.get('product') or (self.instance.product if self.instance else None)
        quantity = attrs.get('quantity', 1)
        if quantity < product.min_order_qty:
            raise serializers.ValidationError(
                f"Minimum order quantity for {product.name} is {product.min_order_qty}."
            )
        if quantity > product.stock_qty:
            raise serializers.ValidationError(
                f"Only {product.stock_qty} units available in stock."
            )
        return attrs

class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    sku = serializers.CharField(source='product.sku', read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'sku', 'product_name', 'quantity', 'unit_price', 'line_total']

class InvoiceSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    buyer_company = serializers.CharField(source='order.buyer.company_name', read_only=True)
    buyer_tax_id = serializers.CharField(source='order.buyer.tax_id', read_only=True)
    total_amount = serializers.DecimalField(source='order.total_amount', max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = Invoice
        fields = [
            'id', 'invoice_number', 'order', 'order_number',
            'buyer_company', 'buyer_tax_id', 'total_amount',
            'payment_status', 'issued_at', 'due_date'
        ]

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    invoice = InvoiceSerializer(read_only=True)
    buyer_email = serializers.CharField(source='buyer.email', read_only=True)
    buyer_company = serializers.CharField(source='buyer.company_name', read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'buyer', 'buyer_email', 'buyer_company',
            'status', 'subtotal', 'tax_amount', 'total_amount',
            'shipping_address', 'notes', 'items', 'invoice', 'created_at'
        ]
        read_only_fields = ['buyer', 'subtotal', 'tax_amount', 'total_amount']