import { useEffect, useState } from 'react';
import {
  Package, ShoppingCart, FileText, ShieldCheck, LogOut,
  Plus, Trash2, Printer, CheckCircle, AlertCircle, ClipboardList,
  Building2, Lock, TrendingUp, Layers, ArrowRight, Search, X, Sparkles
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
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [cartOpen, setCartOpen] = useState(false);
  const [shippingAddress, setShippingAddress] = useState('Plot 42, MIDC Industrial Area, Pune - 411019');
  const [notes, setNotes] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [newProduct, setNewProduct] = useState({
    sku: '', name: '', category: 'Industrial', unit_price: '', min_order_qty: 1, stock_qty: 50
  });
  const [toast, setToast] = useState(null);

  const notify = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3800);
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
      notify('error', err.response?.data?.detail || 'Failed to sync workspace data.');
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
      notify('error', 'Invalid credentials. Select a demo account below.');
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
  };

  const addToCart = async (productId) => {
    try {
      await api.post('/cart/', { product: productId, quantity: Number(quantities[productId] || 1) });
      notify('success', 'Added to B2B purchase cart');
      await loadData();
      setCartOpen(true);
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
      notify('success', `Order ${res.data.order_number} confirmed & invoice issued!`);
      setNotes('');
      setCartOpen(false);
      setTab('orders');
      loadData();
    } catch (err) {
      notify('error', err.response?.data?.error || 'Checkout failed.');
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status/`, { status });
      notify('success', `Order transitioned to ${status}`);
      loadData();
    } catch (err) {
      notify('error', err.response?.data?.error || 'Status update failed.');
    }
  };

  const updateStock = async (productId, stock_qty) => {
    try {
      await api.patch(`/products/${productId}/`, { stock_qty: Number(stock_qty) });
      notify('success', 'Warehouse stock updated');
      loadData();
    } catch {
      notify('error', 'Failed to update stock.');
    }
  };

  const createProduct = async (e) => {
    e.preventDefault();
    try {
      await api.post('/products/', newProduct);
      notify('success', 'New wholesale SKU published');
      setNewProduct({ sku: '', name: '', category: 'Industrial', unit_price: '', min_order_qty: 1, stock_qty: 50 });
      loadData();
    } catch (err) {
      notify('error', JSON.stringify(err.response?.data || 'Error creating product'));
    }
  };

  const markInvoicePaid = async (invoiceId) => {
    await api.patch(`/invoices/${invoiceId}/mark-paid/`);
    notify('success', 'Invoice settled & marked PAID');
    loadData();
  };

  if (!user) {
    return (
      <div className="auth-wrapper">
        <div className="auth-brand-panel">
          <div className="auth-glow" />
          <div>
            <div className="auth-badge">
              <Sparkles size={14} /> APEX B2B COMMERCE OS
            </div>
            <h1 style={{ fontSize: '2.6rem', fontWeight: 800, marginTop: 24, lineHeight: 1.12, letterSpacing: '-0.03em' }}>
              Wholesale procurement,<br />engineered for speed.
            </h1>
            <p style={{ color: '#94a3b8', marginTop: 16, maxWidth: 460, fontSize: '1rem', lineHeight: 1.6 }}>
              Manage bulk inventory, enforce MOQ policies, lock stock atomically at checkout, and generate GST-compliant Net-30 invoices in seconds.
            </p>

            <div className="auth-preview-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#818cf8', letterSpacing: '0.05em' }}>LIVE SYSTEM GUARANTEES</span>
                <span className="mono" style={{ fontSize: '0.75rem', color: '#10b981' }}>● 99.9% ACID SAFE</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: 14, borderRadius: 12 }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>Row-Level Locks</div>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 2 }}>Zero overselling under concurrent buyer checkouts.</div>
                </div>
                <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: 14, borderRadius: 12 }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>Immutable Audits</div>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 2 }}>Every SKU edit, order & payment logged with actor metadata.</div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
            Arrowstack Full Stack Internship • Project 1
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="auth-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div className="brand-logo"><Building2 size={20} /></div>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em' }}>Welcome back</h2>
                <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Sign in to your B2B distribution portal</p>
              </div>
            </div>

            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>Work Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>Password</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px 16px', fontSize: '0.92rem' }}>
                Sign In to Portal <ArrowRight size={16} />
              </button>
            </form>

            <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
              <p style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
                One-Click Sandbox Roles
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ justifyContent: 'center', fontSize: '0.82rem' }}
                  onClick={() => { setEmail('buyer@retailer.com'); setPassword('Buyer@123'); }}
                >
                  B2B Buyer
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ justifyContent: 'center', fontSize: '0.82rem' }}
                  onClick={() => { setEmail('admin@distributor.com'); setPassword('Admin@123'); }}
                >
                  Distributor Admin
                </button>
              </div>
            </div>
          </div>
        </div>
        {toast && (
          <div className={`toast toast-${toast.type}`}>
            {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle size={18} />}
            {toast.text}
          </div>
        )}
      </div>
    );
  }

  const categories = ['ALL', ...new Set(products.map((p) => p.category))];
  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const cartSubtotal = cart.reduce((sum, item) => sum + Number(item.line_total), 0);
  const totalOrderValue = orders.reduce((sum, o) => sum + Number(o.total_amount), 0);
  const lowStockCount = products.filter((p) => p.stock_qty <= 15).length;

  const pageTitles = {
    catalog: user.role === 'ADMIN' ? 'Inventory & SKU Management' : 'Wholesale Product Catalog',
    orders: user.role === 'ADMIN' ? 'Distributor Order Fulfillment' : 'Purchase Orders',
    invoices: 'GST Invoices & Net-30 Ledger',
    audit: 'System Security & Audit Trail',
  };

  return (
    <div className="app-shell">
      {/* FIXED ENTERPRISE SIDEBAR */}
      <aside className="sidebar">
        <div>
          <div className="brand-header">
            <div className="brand-logo"><Package size={20} /></div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.02rem', color: '#fff', letterSpacing: '-0.01em' }}>Apex B2B</div>
              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Order Management</div>
            </div>
          </div>

          <div className="nav-section-label">Workspace</div>
          <button className={`nav-item ${tab === 'catalog' ? 'active' : ''}`} onClick={() => setTab('catalog')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Package size={17} /> {user.role === 'ADMIN' ? 'Inventory SKUs' : 'Catalog'}
            </span>
            <span className="nav-pill-count">{products.length}</span>
          </button>

          <button className={`nav-item ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ClipboardList size={17} /> Orders
            </span>
            <span className="nav-pill-count">{orders.length}</span>
          </button>

          <button className={`nav-item ${tab === 'invoices' ? 'active' : ''}`} onClick={() => setTab('invoices')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <FileText size={17} /> Invoices
            </span>
            <span className="nav-pill-count">{invoices.length}</span>
          </button>

          {user.role === 'ADMIN' && (
            <>
              <div className="nav-section-label">Governance</div>
              <button className={`nav-item ${tab === 'audit' ? 'active' : ''}`} onClick={() => setTab('audit')}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ShieldCheck size={17} /> Audit Trail
                </span>
                <span className="nav-pill-count">{auditLogs.length}</span>
              </button>
            </>
          )}
        </div>

        <div className="sidebar-footer">
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {user.company_name || user.username}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: 10 }}>{user.email}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, background: 'rgba(99,102,241,0.2)', color: '#a5b4fc', padding: '3px 8px', borderRadius: 6 }}>
              {user.role}
            </span>
            <button
              onClick={handleLogout}
              style={{ background: 'transparent', border: 'none', color: '#f87171', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
            >
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="main-area">
        <header className="topbar">
          <div>
            <h1 style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.02em' }}>{pageTitles[tab]}</h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                placeholder="Search SKU or product name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {user.role === 'BUYER' && (
              <button className="btn btn-primary" onClick={() => setCartOpen(true)}>
                <ShoppingCart size={16} /> Cart ({cart.length})
              </button>
            )}
          </div>
        </header>

        <div className="content-wrap">
          {/* KPI SUMMARY STRIP */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <div>
                <div className="kpi-label">Active Catalog SKUs</div>
                <div className="kpi-value">{products.length}</div>
                <div className="kpi-sub">Wholesale items listed</div>
              </div>
              <div className="kpi-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}><Layers size={20} /></div>
            </div>

            <div className="kpi-card">
              <div>
                <div className="kpi-label">{user.role === 'ADMIN' ? 'Total Orders' : 'My Orders'}</div>
                <div className="kpi-value">{orders.length}</div>
                <div className="kpi-sub">Synced with invoice ledger</div>
              </div>
              <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#10b981' }}><ClipboardList size={20} /></div>
            </div>

            <div className="kpi-card">
              <div>
                <div className="kpi-label">{user.role === 'ADMIN' ? 'Gross Order Volume' : 'Total Procurement'}</div>
                <div className="kpi-value">₹{totalOrderValue.toLocaleString()}</div>
                <div className="kpi-sub">Inclusive of 18% GST</div>
              </div>
              <div className="kpi-icon" style={{ background: '#fffbeb', color: '#f59e0b' }}><TrendingUp size={20} /></div>
            </div>

            <div className="kpi-card">
              <div>
                <div className="kpi-label">{user.role === 'ADMIN' ? 'Low / Out of Stock' : 'Pending Cart Value'}</div>
                <div className="kpi-value">
                  {user.role === 'ADMIN' ? lowStockCount : `₹${cartSubtotal.toLocaleString()}`}
                </div>
                <div className="kpi-sub">{user.role === 'ADMIN' ? 'SKUs needing restock' : `${cart.length} items ready`}</div>
              </div>
              <div className="kpi-icon" style={{ background: '#fef2f2', color: '#ef4444' }}><ShoppingCart size={20} /></div>
            </div>
          </div>

          {/* CATALOG / INVENTORY TAB */}
          {tab === 'catalog' && (
            <div>
              {user.role === 'ADMIN' && (
                <form className="card" onSubmit={createProduct}>
                  <h3 style={{ marginBottom: 14, fontSize: '1rem' }}>Publish New Wholesale SKU</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
                    <input placeholder="SKU (e.g. SKU-1007)" value={newProduct.sku} onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })} required />
                    <input placeholder="Product Name" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} required />
                    <input placeholder="Category" value={newProduct.category} onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })} required />
                    <input type="number" step="0.01" placeholder="Unit Price (₹)" value={newProduct.unit_price} onChange={(e) => setNewProduct({ ...newProduct, unit_price: e.target.value })} required />
                    <input type="number" placeholder="MOQ" value={newProduct.min_order_qty} onChange={(e) => setNewProduct({ ...newProduct, min_order_qty: Number(e.target.value) })} required />
                    <input type="number" placeholder="Initial Stock" value={newProduct.stock_qty} onChange={(e) => setNewProduct({ ...newProduct, stock_qty: Number(e.target.value) })} required />
                  </div>
                  <button className="btn btn-primary" style={{ marginTop: 14 }}><Plus size={16} /> Add to Catalog</button>
                </form>
              )}

              <div className="filter-bar">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    className={`filter-chip ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid-3">
                {filteredProducts.map((p) => {
                  const stockPct = Math.min(100, Math.round((p.stock_qty / 150) * 100));
                  const barColor = p.stock_qty === 0 ? '#ef4444' : p.stock_qty <= 15 ? '#f59e0b' : '#10b981';

                  return (
                    <div className="card product-card" key={p.id}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <span className="mono" style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--muted)', background: '#f1f5f9', padding: '3px 8px', borderRadius: 6 }}>
                            {p.sku}
                          </span>
                          <span className={`badge badge-${p.stock_status}`}>{p.stock_status.replace('_', ' ')}</span>
                        </div>

                        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)', marginBottom: 4 }}>{p.category}</div>
                        <h3 style={{ fontSize: '1.04rem', fontWeight: 700, marginBottom: 10, color: 'var(--text)' }}>{p.name}</h3>
                        <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text)' }}>
                          ₹{Number(p.unit_price).toLocaleString()} <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--muted)' }}>/ unit</span>
                        </div>

                        <div style={{ marginTop: 14 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            <span>MOQ: <strong>{p.min_order_qty} units</strong></span>
                            <span>Stock: <strong>{p.stock_qty}</strong></span>
                          </div>
                          <div className="stock-track">
                            <div className="stock-fill" style={{ width: `${stockPct}%`, background: barColor }} />
                          </div>
                        </div>
                      </div>

                      {user.role === 'BUYER' ? (
                        <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
                          <input
                            type="number"
                            min={p.min_order_qty}
                            max={p.stock_qty}
                            value={quantities[p.id] ?? p.min_order_qty}
                            onChange={(e) => setQuantities({ ...quantities, [p.id]: e.target.value })}
                            style={{ width: 84, marginTop: 0 }}
                            disabled={p.stock_qty === 0}
                          />
                          <button
                            className="btn btn-primary"
                            style={{ flex: 1, justifyContent: 'center' }}
                            disabled={p.stock_qty === 0}
                            onClick={() => addToCart(p.id)}
                          >
                            <ShoppingCart size={15} /> {p.stock_qty === 0 ? 'Sold Out' : 'Add to Cart'}
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: 8, marginTop: 18, alignItems: 'center' }}>
                          <input
                            type="number"
                            defaultValue={p.stock_qty}
                            id={`stock-${p.id}`}
                            style={{ width: 96, marginTop: 0 }}
                          />
                          <button
                            className="btn btn-outline"
                            style={{ flex: 1, justifyContent: 'center' }}
                            onClick={() => updateStock(p.id, document.getElementById(`stock-${p.id}`).value)}
                          >
                            Update Stock
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {tab === 'orders' && (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <table>
                <thead>
                  <tr>
                    <th>Order ID</th><th>Buyer Organization</th><th>Line Items</th><th>Total (incl. GST)</th><th>Status</th><th>Tax Invoice</th>
                    {user.role === 'ADMIN' && <th>Fulfillment</th>}
                  </tr>
                </thead>
                <tbody>
                  {orders.map((ord) => (
                    <tr key={ord.id}>
                      <td><strong className="mono">{ord.order_number}</strong></td>
                      <td>{ord.buyer_company || ord.buyer_email}</td>
                      <td>{ord.items.map((i) => `${i.sku} (×${i.quantity})`).join(', ')}</td>
                      <td><strong>₹{Number(ord.total_amount).toLocaleString()}</strong></td>
                      <td><span className={`badge badge-${ord.status}`}>{ord.status}</span></td>
                      <td>
                        {ord.invoice && (
                          <button className="btn btn-outline" onClick={() => setSelectedInvoice(ord)}>
                            <Printer size={14} /> <span className="mono">{ord.invoice.invoice_number}</span>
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
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <table>
                <thead>
                  <tr>
                    <th>Invoice #</th><th>Order #</th><th>Buyer</th><th>Amount</th><th>Net-30 Due</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td><strong className="mono">{inv.invoice_number}</strong></td>
                      <td className="mono">{inv.order_number}</td>
                      <td>{inv.buyer_company}</td>
                      <td><strong>₹{Number(inv.total_amount).toLocaleString()}</strong></td>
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

          {/* AUDIT TRAIL TAB */}
          {tab === 'audit' && user.role === 'ADMIN' && (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <table>
                <thead>
                  <tr>
                    <th>Timestamp</th><th>Actor</th><th>Event Action</th><th>Target Entity</th><th>Payload</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>{new Date(log.created_at).toLocaleString()}</td>
                      <td>{log.actor_email}</td>
                      <td><span className="badge badge-CONFIRMED mono">{log.action}</span></td>
                      <td className="mono">{log.entity_type} #{log.entity_id}</td>
                      <td><code style={{ fontSize: '0.78rem', color: '#334155' }}>{JSON.stringify(log.details)}</code></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* SLIDE-OVER CART DRAWER */}
      {cartOpen && user.role === 'BUYER' && (
        <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 800 }}>Purchase Cart ({cart.length})</h2>
                <button className="btn btn-outline" style={{ padding: 6 }} onClick={() => setCartOpen(false)}><X size={18} /></button>
              </div>

              {cart.length === 0 ? (
                <p style={{ color: 'var(--muted)', marginTop: 32, textAlign: 'center' }}>Your B2B cart is empty.</p>
              ) : (
                <div style={{ marginTop: 16 }}>
                  {cart.map((item) => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                      <div>
                        <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>{item.product_detail.sku}</div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.product_detail.name}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                          {item.quantity} × ₹{Number(item.product_detail.unit_price).toLocaleString()}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <strong>₹{Number(item.line_total).toLocaleString()}</strong>
                        <button className="btn btn-outline" style={{ padding: 6 }} onClick={() => removeCartItem(item.id)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <form onSubmit={handleCheckout} style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Delivery Warehouse Address</label>
                <textarea rows="2" value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} required />

                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginTop: 10 }}>PO / Dispatch Instructions</label>
                <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional gate or dock notes" />

                <div style={{ background: '#f8fafc', padding: 14, borderRadius: 12, marginTop: 16, fontSize: '0.88rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ color: 'var(--muted)' }}>Subtotal</span><strong>₹{cartSubtotal.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ color: 'var(--muted)' }}>GST (18%)</span><strong>₹{(cartSubtotal * 0.18).toFixed(2)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.05rem', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                    <span>Grand Total</span><strong>₹{(cartSubtotal * 1.18).toFixed(2)}</strong>
                  </div>
                </div>

                <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 14, padding: '12px' }}>
                  Confirm Order & Issue Invoice
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* PRINTABLE TAX INVOICE MODAL */}
      {selectedInvoice && (
        <div className="modal-backdrop" onClick={() => setSelectedInvoice(null)}>
          <div className="modal" id="printable-invoice" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 18 }}>
              <div>
                <h2 style={{ fontWeight: 800 }}>TAX INVOICE</h2>
                <p style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>Apex Industrial Distributors Pvt. Ltd. • GSTIN: 27AABCA1234F1Z5</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong className="mono">{selectedInvoice.invoice?.invoice_number}</strong>
                <p style={{ fontSize: '0.84rem' }}>Order: <span className="mono">{selectedInvoice.order_number}</span></p>
                <p style={{ fontSize: '0.84rem' }}>Due: {selectedInvoice.invoice?.due_date}</p>
              </div>
            </div>
            <div style={{ background: '#f8fafc', padding: 14, borderRadius: 10, marginBottom: 18, fontSize: '0.88rem' }}>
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
                    <td className="mono">{item.sku}</td>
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
              <h3 style={{ marginTop: 6 }}>Grand Total: ₹{Number(selectedInvoice.total_amount).toLocaleString()}</h3>
            </div>
            <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
              <button className="btn btn-outline" onClick={() => setSelectedInvoice(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => window.print()}><Printer size={15} /> Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING TOAST NOTIFICATION */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.type === 'error' ? <AlertCircle size={18} color="#f87171" /> : <CheckCircle size={18} color="#34d399" />}
          {toast.text}
        </div>
      )}
    </div>
  );
}