import { useEffect, useState } from 'react';
import {
  Package, ShoppingCart, FileText, ShieldCheck, LogOut,
  Plus, Trash2, Printer, CheckCircle, AlertCircle, ClipboardList,
  Building2, Lock, TrendingUp, Layers, ArrowRight
} from 'lucide-react';
import api from './api';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [email, setEmail] = useState('buyer@retailer.com');
  const [password, setPassword] = useState('Buyer@123');
  const [tab, setTab] = useState('catalog');
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [shippingAddress, setShippingAddress] = useState('Plot 42, MIDC Industrial Area, Pune - 411019');
  const [notes, setNotes] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [newProduct, setNewProduct] = useState({
    sku: '', name: '', category: 'Industrial', unit_price: '', min_order_qty: 1, stock_qty: 50
  });
  const [banner, setBanner] = useState(null);

  const notify = (type, text) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const loadData = async () => {
    try {
      const [prodRes, ordRes, invRes] = await Promise.all([
        api.get('/products/'),
        api.get('/orders/'),
        api.get('/invoices/'),
      ]);
      setProducts(prodRes.data);
      setOrders(ordRes.data);
      setInvoices(invRes.data);

      const initialQty = {};
      prodRes.data.forEach((p) => { initialQty[p.id] = p.min_order_qty; });
      setQuantities((prev) => ({ ...initialQty, ...prev }));

      if (user?.role === 'BUYER') {
        const cartRes = await api.get('/cart/');
        setCart(cartRes.data);
      } else if (user?.role === 'ADMIN') {
        const logRes = await api.get('/audit-logs/');
        setAuditLogs(logRes.data);
      }
    } catch (err) {
      notify('error', err.response?.data?.detail || 'Failed to load workspace data.');
    }
  };

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/login/', { email, password });
      localStorage.setItem('access_token', res.data.access);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      setTab(res.data.user.role === 'ADMIN' ? 'orders' : 'catalog');
    } catch {
      notify('error', 'Invalid credentials. Use demo buttons below.');
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
  };

  const addToCart = async (productId) => {
    try {
      await api.post('/cart/', { product: productId, quantity: Number(quantities[productId] || 1) });
      notify('success', 'Item added to B2B cart.');
      loadData();
    } catch (err) {
      const msg = err.response?.data?.non_field_errors?.[0] || err.response?.data?.error || 'Could not add item.';
      notify('error', msg);
    }
  };

  const removeCartItem = async (id) => {
    await api.delete(`/cart/${id}/`);
    loadData();
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/orders/checkout/', { shipping_address: shippingAddress, notes });
      notify('success', `Order ${res.data.order_number} placed & invoice generated!`);
      setNotes('');
      setTab('orders');
      loadData();
    } catch (err) {
      notify('error', err.response?.data?.error || 'Checkout failed.');
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status/`, { status });
      notify('success', `Order marked as ${status}.`);
      loadData();
    } catch (err) {
      notify('error', err.response?.data?.error || 'Status update failed.');
    }
  };

  const updateStock = async (productId, stock_qty) => {
    try {
      await api.patch(`/products/${productId}/`, { stock_qty: Number(stock_qty) });
      notify('success', 'Inventory stock updated.');
      loadData();
    } catch {
      notify('error', 'Failed to update stock.');
    }
  };

  const createProduct = async (e) => {
    e.preventDefault();
    try {
      await api.post('/products/', newProduct);
      notify('success', 'New SKU added to wholesale catalog.');
      setNewProduct({ sku: '', name: '', category: 'Industrial', unit_price: '', min_order_qty: 1, stock_qty: 50 });
      loadData();
    } catch (err) {
      notify('error', JSON.stringify(err.response?.data || 'Error creating product'));
    }
  };

  const markInvoicePaid = async (invoiceId) => {
    await api.patch(`/invoices/${invoiceId}/mark-paid/`);
    notify('success', 'Invoice marked as PAID.');
    loadData();
  };

  if (!user) {
    return (
      <div className="auth-wrapper">
        <div className="auth-brand-panel">
          <div>
            <div className="auth-pill">
              <Building2 size={15} /> ENTERPRISE WHOLESALE SUITE
            </div>
            <h1 style={{ fontSize: '2.4rem', fontWeight: 800, marginTop: 24, lineHeight: 1.15, letterSpacing: '-0.02em' }}>
              Apex B2B Order &<br />Supply Management
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.78)', marginTop: 14, maxWidth: 460, fontSize: '1rem' }}>
              Streamlined wholesale procurement with atomic stock reservation, automated GST invoicing, and full distributor audit trails.
            </p>

            <div className="auth-feature-grid">
              <div className="auth-feature-box">
                <strong style={{ display: 'block', fontSize: '0.95rem' }}>Role-Based Access</strong>
                <span style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.72)' }}>
                  Dedicated workspaces for B2B Buyers & Distributor Admins.
                </span>
              </div>
              <div className="auth-feature-box">
                <strong style={{ display: 'block', fontSize: '0.95rem' }}>Atomic Stock Lock</strong>
                <span style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.72)' }}>
                  Row-level DB locking prevents overselling on concurrent checkouts.
                </span>
              </div>
            </div>
          </div>

          <div style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.65)' }}>
            Arrowstack Full Stack Internship • Project 1
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="auth-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <div style={{ background: 'var(--primary-light)', color: 'var(--primary)', padding: 10, borderRadius: 10 }}>
                <Lock size={20} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Sign in to Portal</h2>
                <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Access your B2B procurement dashboard</p>
              </div>
            </div>

            {banner && <div className={`alert alert-${banner.type}`} style={{ marginTop: 16 }}>{banner.text}</div>}

            <form onSubmit={handleLogin} style={{ marginTop: 20 }}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>Work Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>Password</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '11px 16px' }}>
                Sign In to Workspace <ArrowRight size={16} />
              </button>
            </form>

            <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 10 }}>
                Quick Demo Accounts
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ justifyContent: 'center', fontSize: '0.82rem' }}
                  onClick={() => { setEmail('buyer@retailer.com'); setPassword('Buyer@123'); }}
                >
                  Buyer Account
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ justifyContent: 'center', fontSize: '0.82rem' }}
                  onClick={() => { setEmail('admin@distributor.com'); setPassword('Admin@123'); }}
                >
                  Admin Account
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cartSubtotal = cart.reduce((sum, item) => sum + Number(item.line_total), 0);
  const totalOrderValue = orders.reduce((sum, o) => sum + Number(o.total_amount), 0);
  const lowStockCount = products.filter((p) => p.stock_qty <= 15).length;

  return (
    <div>
      <header className="navbar">
        <h1><Package size={22} /> Apex B2B Order Platform</h1>
        <div className="nav-right">
          <span>{user.company_name || user.email}</span>
          <span className="role-chip">{user.role}</span>
          <button className="btn btn-outline" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.25)' }} onClick={handleLogout}>
            <LogOut size={15} /> Logout
          </button>
        </div>
      </header>

      <main className="container">
        {banner && (
          <div className={`alert alert-${banner.type}`} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {banner.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle size={18} />}
            {banner.text}
          </div>
        )}

        {/* KPI SUMMARY STRIP */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div>
              <div className="kpi-label">Active SKUs</div>
              <div className="kpi-value">{products.length}</div>
            </div>
            <div className="kpi-icon"><Layers size={20} /></div>
          </div>
          <div className="kpi-card">
            <div>
              <div className="kpi-label">{user.role === 'ADMIN' ? 'Total Orders' : 'My Orders'}</div>
              <div className="kpi-value">{orders.length}</div>
            </div>
            <div className="kpi-icon"><ClipboardList size={20} /></div>
          </div>
          <div className="kpi-card">
            <div>
              <div className="kpi-label">{user.role === 'ADMIN' ? 'Gross Order Volume' : 'Total Spend'}</div>
              <div className="kpi-value">₹{totalOrderValue.toLocaleString()}</div>
            </div>
            <div className="kpi-icon"><TrendingUp size={20} /></div>
          </div>
          <div className="kpi-card">
            <div>
              <div className="kpi-label">{user.role === 'ADMIN' ? 'Low / Out of Stock' : 'Items in Cart'}</div>
              <div className="kpi-value">{user.role === 'ADMIN' ? lowStockCount : cart.length}</div>
            </div>
            <div className="kpi-icon"><ShoppingCart size={20} /></div>
          </div>
        </div>

        <div className="tabs">
          <button className={`tab-btn ${tab === 'catalog' ? 'active' : ''}`} onClick={() => setTab('catalog')}>
            <Package size={16} /> {user.role === 'ADMIN' ? 'Inventory & SKUs' : 'Wholesale Catalog'}
          </button>
          {user.role === 'BUYER' && (
            <button className={`tab-btn ${tab === 'cart' ? 'active' : ''}`} onClick={() => setTab('cart')}>
              <ShoppingCart size={16} /> Cart ({cart.length})
            </button>
          )}
          <button className={`tab-btn ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
            <ClipboardList size={16} /> Orders ({orders.length})
          </button>
          <button className={`tab-btn ${tab === 'invoices' ? 'active' : ''}`} onClick={() => setTab('invoices')}>
            <FileText size={16} /> Invoices ({invoices.length})
          </button>
          {user.role === 'ADMIN' && (
            <button className={`tab-btn ${tab === 'audit' ? 'active' : ''}`} onClick={() => setTab('audit')}>
              <ShieldCheck size={16} /> Audit Trail ({auditLogs.length})
            </button>
          )}
        </div>

        {/* CATALOG / INVENTORY TAB */}
        {tab === 'catalog' && (
          <div>
            {user.role === 'ADMIN' && (
              <form className="card" onSubmit={createProduct}>
                <h3 style={{ marginBottom: 14 }}>Add New Wholesale SKU</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                  <input placeholder="SKU (e.g. SKU-1007)" value={newProduct.sku} onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })} required />
                  <input placeholder="Product Name" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} required />
                  <input placeholder="Category" value={newProduct.category} onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })} required />
                  <input type="number" step="0.01" placeholder="Unit Price (₹)" value={newProduct.unit_price} onChange={(e) => setNewProduct({ ...newProduct, unit_price: e.target.value })} required />
                  <input type="number" placeholder="MOQ" value={newProduct.min_order_qty} onChange={(e) => setNewProduct({ ...newProduct, min_order_qty: Number(e.target.value) })} required />
                  <input type="number" placeholder="Initial Stock" value={newProduct.stock_qty} onChange={(e) => setNewProduct({ ...newProduct, stock_qty: Number(e.target.value) })} required />
                </div>
                <button className="btn btn-primary" style={{ marginTop: 14 }}><Plus size={16} /> Add Product</button>
              </form>
            )}

            <div className="grid-3">
              {products.map((p) => (
                <div className="card product-card" key={p.id} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', marginBottom: 0 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted)' }}>{p.sku} • {p.category}</span>
                      <span className={`badge badge-${p.stock_status}`}>{p.stock_status.replace('_', ' ')}</span>
                    </div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 8 }}>{p.name}</h3>
                    <p style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--primary)' }}>₹{Number(p.unit_price).toLocaleString()}</p>
                    <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginTop: 6 }}>
                      MOQ: <strong>{p.min_order_qty}</strong> units • Available: <strong>{p.stock_qty}</strong>
                    </p>
                  </div>

                  {user.role === 'BUYER' ? (
                    <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
                      <input
                        type="number"
                        min={p.min_order_qty}
                        max={p.stock_qty}
                        value={quantities[p.id] ?? p.min_order_qty}
                        onChange={(e) => setQuantities({ ...quantities, [p.id]: e.target.value })}
                        style={{ width: 88, marginTop: 0 }}
                        disabled={p.stock_qty === 0}
                      />
                      <button
                        className="btn btn-primary"
                        style={{ flex: 1, justifyContent: 'center' }}
                        disabled={p.stock_qty === 0}
                        onClick={() => addToCart(p.id)}
                      >
                        <ShoppingCart size={15} /> {p.stock_qty === 0 ? 'Out of Stock' : 'Add to Cart'}
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 8, marginTop: 18, alignItems: 'center' }}>
                      <input
                        type="number"
                        defaultValue={p.stock_qty}
                        id={`stock-${p.id}`}
                        style={{ width: 100, marginTop: 0 }}
                      />
                      <button
                        className="btn btn-outline"
                        onClick={() => updateStock(p.id, document.getElementById(`stock-${p.id}`).value)}
                      >
                        Update Stock
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CART TAB */}
        {tab === 'cart' && user.role === 'BUYER' && (
          <div className="card">
            <h3 style={{ marginBottom: 16 }}>B2B Order Cart</h3>
            {cart.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>Your cart is empty. Add items from the wholesale catalog.</p>
            ) : (
              <>
                <table>
                  <thead>
                    <tr>
                      <th>SKU</th><th>Product</th><th>Unit Price</th><th>Qty</th><th>Line Total</th><th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((item) => (
                      <tr key={item.id}>
                        <td><strong>{item.product_detail.sku}</strong></td>
                        <td>{item.product_detail.name}</td>
                        <td>₹{Number(item.product_detail.unit_price).toLocaleString()}</td>
                        <td>{item.quantity}</td>
                        <td><strong>₹{Number(item.line_total).toLocaleString()}</strong></td>
                        <td>
                          <button className="btn btn-outline" onClick={() => removeCartItem(item.id)}>
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <form onSubmit={handleCheckout} style={{ marginTop: 22, display: 'grid', gridTemplateColumns: '1fr 340px', gap: 22 }}>
                  <div>
                    <label style={{ fontWeight: 600, fontSize: '0.85rem' }}>Warehouse / Delivery Address</label>
                    <textarea rows="2" value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} required />
                    <label style={{ fontWeight: 600, fontSize: '0.85rem', display: 'block', marginTop: 12 }}>PO / Dispatch Notes (Optional)</label>
                    <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g., Deliver before 5 PM at Gate 2" />
                  </div>
                  <div style={{ background: '#f8fafc', padding: 18, borderRadius: 12, border: '1px solid var(--border)' }}>
                    <p style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span>Subtotal:</span> <strong>₹{cartSubtotal.toLocaleString()}</strong>
                    </p>
                    <p style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span>GST (18%):</span> <strong>₹{(cartSubtotal * 0.18).toFixed(2)}</strong>
                    </p>
                    <hr style={{ borderColor: 'var(--border)', margin: '12px 0' }} />
                    <p style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', marginBottom: 16 }}>
                      <span>Total:</span> <strong>₹{(cartSubtotal * 1.18).toFixed(2)}</strong>
                    </p>
                    <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                      Place B2B Order & Generate Invoice
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === 'orders' && (
          <div className="card">
            <h3 style={{ marginBottom: 16 }}>{user.role === 'ADMIN' ? 'All Distributor Orders' : 'My Purchase Orders'}</h3>
            <table>
              <thead>
                <tr>
                  <th>Order #</th><th>Buyer</th><th>Items</th><th>Total (incl. GST)</th><th>Status</th><th>Invoice</th>
                  {user.role === 'ADMIN' && <th>Update Status</th>}
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td><strong>{ord.order_number}</strong></td>
                    <td>{ord.buyer_company || ord.buyer_email}</td>
                    <td>{ord.items.map((i) => `${i.sku} (x${i.quantity})`).join(', ')}</td>
                    <td><strong>₹{Number(ord.total_amount).toLocaleString()}</strong></td>
                    <td><span className={`badge badge-${ord.status}`}>{ord.status}</span></td>
                    <td>
                      {ord.invoice && (
                        <button className="btn btn-outline" onClick={() => setSelectedInvoice(ord)}>
                          <Printer size={14} /> {ord.invoice.invoice_number}
                        </button>
                      )}
                    </td>
                    {user.role === 'ADMIN' && (
                      <td>
                        <select
                          value={ord.status}
                          disabled={ord.status === 'CANCELLED'}
                          onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                          style={{ marginTop: 0, width: 145 }}
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="CONFIRMED">CONFIRMED</option>
                          <option value="DISPATCHED">DISPATCHED</option>
                          <option value="DELIVERED">DELIVERED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* INVOICES TAB */}
        {tab === 'invoices' && (
          <div className="card">
            <h3 style={{ marginBottom: 16 }}>Generated B2B Invoices</h3>
            <table>
              <thead>
                <tr>
                  <th>Invoice #</th><th>Order #</th><th>Buyer</th><th>Amount</th><th>Due Date</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td><strong>{inv.invoice_number}</strong></td>
                    <td>{inv.order_number}</td>
                    <td>{inv.buyer_company}</td>
                    <td>₹{Number(inv.total_amount).toLocaleString()}</td>
                    <td>{inv.due_date}</td>
                    <td><span className={`badge badge-${inv.payment_status}`}>{inv.payment_status}</span></td>
                    <td style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn btn-outline"
                        onClick={() => setSelectedInvoice(orders.find((o) => o.id === inv.order))}
                      >
                        View / Print
                      </button>
                      {user.role === 'ADMIN' && inv.payment_status !== 'PAID' && (
                        <button className="btn btn-success" onClick={() => markInvoicePaid(inv.id)}>
                          Mark Paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* AUDIT TRAIL TAB (ADMIN ONLY) */}
        {tab === 'audit' && user.role === 'ADMIN' && (
          <div className="card">
            <h3 style={{ marginBottom: 16 }}>Immutable System Audit Trail</h3>
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th><th>Actor</th><th>Action</th><th>Entity</th><th>Metadata</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{new Date(log.created_at).toLocaleString()}</td>
                    <td>{log.actor_email}</td>
                    <td><strong>{log.action}</strong></td>
                    <td>{log.entity_type} #{log.entity_id}</td>
                    <td><code>{JSON.stringify(log.details)}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* PRINTABLE TAX INVOICE MODAL */}
      {selectedInvoice && (
        <div className="modal-backdrop" onClick={() => setSelectedInvoice(null)}>
          <div className="modal" id="printable-invoice" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <div>
                <h2>TAX INVOICE</h2>
                <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Apex Industrial Distributors Pvt. Ltd. • GSTIN: 27AABCA1234F1Z5</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong>{selectedInvoice.invoice?.invoice_number}</strong>
                <p style={{ fontSize: '0.85rem' }}>Order: {selectedInvoice.order_number}</p>
                <p style={{ fontSize: '0.85rem' }}>Due: {selectedInvoice.invoice?.due_date}</p>
              </div>
            </div>
            <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, marginBottom: 16, fontSize: '0.9rem' }}>
              <strong>Billed To:</strong> {selectedInvoice.buyer_company} ({selectedInvoice.buyer_email})<br />
              <strong>Ship To:</strong> {selectedInvoice.shipping_address}
            </div>
            <table>
              <thead>
                <tr><th>SKU</th><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>
              </thead>
              <tbody>
                {selectedInvoice.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.sku}</td>
                    <td>{item.product_name}</td>
                    <td>{item.quantity}</td>
                    <td>₹{Number(item.unit_price).toLocaleString()}</td>
                    <td>₹{Number(item.line_total).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ textAlign: 'right', marginTop: 18 }}>
              <p>Subtotal: ₹{Number(selectedInvoice.subtotal).toLocaleString()}</p>
              <p>GST (18%): ₹{Number(selectedInvoice.tax_amount).toLocaleString()}</p>
              <h3 style={{ marginTop: 4 }}>Grand Total: ₹{Number(selectedInvoice.total_amount).toLocaleString()}</h3>
            </div>
            <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
              <button className="btn btn-outline" onClick={() => setSelectedInvoice(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => window.print()}><Printer size={15} /> Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}