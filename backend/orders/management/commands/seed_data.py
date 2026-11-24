from decimal import Decimal
from django.core.management.base import BaseCommand
from users.models import User
from orders.models import Product

class Command(BaseCommand):
    help = 'Seeds initial B2B users and wholesale catalog products'

    def handle(self, *args, **kwargs):
        admin, _ = User.objects.get_or_create(
            email='admin@distributor.com',
            defaults={
                'username': 'distributor_admin',
                'role': User.Role.ADMIN,
                'company_name': 'Apex Industrial Distributors Pvt. Ltd.',
                'tax_id': '27AABCA1234F1Z5',
                'is_staff': True,
                'is_superuser': True,
            }
        )
        admin.set_password('Admin@123')
        admin.save()

        buyer, _ = User.objects.get_or_create(
            email='buyer@retailer.com',
            defaults={
                'username': 'metro_retail',
                'role': User.Role.BUYER,
                'company_name': 'Metro Hardware & Supply Co.',
                'tax_id': '27AABCM5678G1Z9',
            }
        )
        buyer.set_password('Buyer@123')
        buyer.save()

        products = [
            ('SKU-1001', 'Industrial Safety Helmets (Box of 20)', 'Safety Gear', Decimal('4200.00'), 2, 85),
            ('SKU-1002', 'Heavy-Duty Copper Wiring 2.5mm (90m Coil)', 'Electrical', Decimal('2850.00'), 5, 120),
            ('SKU-1003', 'LED High-Bay Warehouse Floodlight 150W', 'Lighting', Decimal('3400.00'), 4, 12),
            ('SKU-1004', 'Stainless Steel Ball Valve 2-Inch', 'Plumbing & Valves', Decimal('950.00'), 10, 200),
            ('SKU-1005', '3-Phase Smart Energy Meter', 'Automation', Decimal('6150.00'), 1, 0),
            ('SKU-1006', 'Nitrile Coated Industrial Gloves (Pack of 50)', 'Safety Gear', Decimal('1750.00'), 5, 64),
        ]

        for sku, name, cat, price, moq, stock in products:
            Product.objects.update_or_create(
                sku=sku,
                defaults={
                    'name': name,
                    'category': cat,
                    'unit_price': price,
                    'min_order_qty': moq,
                    'stock_qty': stock,
                    'is_active': True,
                }
            )

        self.stdout.write(self.style.SUCCESS('Seeded Admin, Buyer, and 6 B2B products successfully.'))