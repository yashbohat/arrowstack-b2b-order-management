from datetime import date
from decimal import Decimal
from django.test import TestCase
from rest_framework.test import APIClient
from users.models import User
from orders.models import Product, Order

class B2BOrderWorkflowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            email='admin@test.com', username='admin', password='Password123', role='ADMIN'
        )
        self.buyer = User.objects.create_user(
            email='buyer@test.com', username='buyer', password='Password123', role='BUYER', company_name='Retail Corp'
        )
        self.product = Product.objects.create(
            sku='SKU-TEST', name='Test Valve', category='Hardware',
            unit_price=Decimal('1000.00'), min_order_qty=2, stock_qty=10
        )

    def test_buyer_cannot_create_product_rbac(self):
        self.client.force_authenticate(user=self.buyer)
        res = self.client.post('/api/products/', {
            'sku': 'SKU-HACK', 'name': 'Unauthorized', 'category': 'Test',
            'unit_price': '500.00', 'min_order_qty': 1, 'stock_qty': 5
        })
        self.assertEqual(res.status_code, 403)

    def test_moq_and_stock_validation(self):
        self.client.force_authenticate(user=self.buyer)
        # Below MOQ (min is 2)
        res_moq = self.client.post('/api/cart/', {'product': self.product.id, 'quantity': 1})
        self.assertEqual(res_moq.status_code, 400)
        # Above available stock (max is 10)
        res_stock = self.client.post('/api/cart/', {'product': self.product.id, 'quantity': 15})
        self.assertEqual(res_stock.status_code, 400)

    def test_atomic_checkout_deducts_stock_and_creates_invoice(self):
        self.client.force_authenticate(user=self.buyer)
        self.client.post('/api/cart/', {'product': self.product.id, 'quantity': 4})
        res = self.client.post('/api/orders/checkout/', {'shipping_address': 'MIDC Pune'})
        self.assertEqual(res.status_code, 201)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_qty, 6)
        self.assertIn('invoice', res.data)
        self.assertEqual(Decimal(res.data['total_amount']), Decimal('4720.00'))  # 4000 + 18% GST

    def test_order_cancellation_restores_stock(self):
        self.client.force_authenticate(user=self.buyer)
        self.client.post('/api/cart/', {'product': self.product.id, 'quantity': 3})
        order_res = self.client.post('/api/orders/checkout/', {'shipping_address': 'MIDC Pune'})
        order_id = order_res.data['id']

        self.client.force_authenticate(user=self.admin)
        cancel_res = self.client.patch(f'/api/orders/{order_id}/status/', {'status': 'CANCELLED'})
        self.assertEqual(cancel_res.status_code, 200)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_qty, 10)