# Requirements & Acceptance Criteria — Project 1: B2B Order Management Platform

## 1. Stakeholders & Business Use Case
- **Primary Stakeholders:** Wholesale Buyers (Retail/Industrial procurement managers) and Distributor Admins (Warehouse & operations managers).
- **Decision Enabled:** Real-time visibility into available wholesale stock, automated GST invoicing, and order lifecycle tracking without manual spreadsheet errors.
- **Success Metrics:** 0% overselling under concurrent checkouts, 100% automated invoice generation on order creation, and complete audit logging of stock/order state changes.

## 2. Functional Scope & Acceptance Criteria
1. **Role-Based Access Control (RBAC):** Buyers can browse catalog, manage cart, place orders, and view their own invoices. Admins can create/update SKUs, adjust stock, manage all orders, mark invoices paid, and inspect audit logs.
2. **Inventory & MOQ Enforcement:** Cart and checkout endpoints reject quantities below Minimum Order Quantity (MOQ) or above current stock_qty.
3. **Atomic Order Checkout:** Uses database row locking (select_for_update) inside 	ransaction.atomic() to deduct stock, calculate 18% GST, generate a Net-30 invoice, and clear the cart atomically.
4. **Stock Rollback on Cancellation:** Cancelling a non-cancelled order automatically restores product inventory and records an audit entry.

## 3. Known Limitations & Future Improvements (10x Scale)
- **Current Limitation:** Invoice PDF relies on browser print-to-PDF; payment status is manually toggled by Admin.
- **Next Improvements:** Integrate asynchronous Celery workers for background PDF/email dispatch, Redis caching for high-traffic product catalogs, and webhook-based payment gateway reconciliation.
