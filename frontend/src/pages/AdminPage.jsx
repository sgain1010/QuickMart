import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  LayoutDashboard,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import ProductImage from '../components/ProductImage';
import { useStore } from '../context/StoreContext';
import { formatDate, formatINR, STATUS_BADGE } from '../utils/format';

const EMPTY_FORM = {
  name: '',
  category: 'Electronics',
  brand: '',
  price: '',
  originalPrice: '',
  stock: 25,
  unit: '1 unit',
  badge: '',
  imageUrl: '',
  description: '',
  featured: false,
};

const CATEGORIES = [
  'Electronics',
  'Groceries',
  'Fashion',
  'Home & Kitchen',
  'Beauty & Care',
  'Sports & Fitness',
];

export default function AdminPage() {
  const { user, openAuthModal, showToast, loadCategories } = useStore();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'ADMIN') return;
    setLoading(true);
    try {
      const [s, o, p] = await Promise.all([
        api.adminStats(),
        api.adminOrders(orderFilter === 'ALL' ? '' : orderFilter),
        api.getProducts({ size: 100 }),
      ]);
      setStats(s);
      setOrders(o || []);
      setProducts(p?.items || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [user, orderFilter, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="container" style={{ paddingTop: 40 }}>
        <div className="empty-state">
          <div className="empty-icon"><ShieldAlert size={26} /></div>
          <h3>Admin access required</h3>
          <p>Sign in with the admin account (admin@quickmart.com / Admin@123) to manage the store.</p>
          <button type="button" className="btn btn-primary" onClick={() => openAuthModal('login')}>
            Sign In as Admin
          </button>
        </div>
      </div>
    );
  }

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name || '',
      category: p.category || 'Electronics',
      brand: p.brand || '',
      price: p.price ?? '',
      originalPrice: p.originalPrice ?? '',
      stock: p.stock ?? 0,
      unit: p.unit || '1 unit',
      badge: p.badge || '',
      imageUrl: p.imageUrl || '',
      description: p.description || '',
      featured: Boolean(p.featured),
    });
    setModalOpen(true);
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        originalPrice: form.originalPrice ? Number(form.originalPrice) : Number(form.price),
        stock: Number(form.stock),
      };
      if (editingId) {
        await api.adminUpdateProduct(editingId, payload);
        showToast('Product updated', 'success');
      } else {
        await api.adminCreateProduct(payload);
        showToast('Product created', 'success');
      }
      setModalOpen(false);
      await Promise.all([loadAll(), loadCategories()]);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (id, name) => {
    if (!window.confirm(`Delete "${name}" from QuickMart?`)) return;
    try {
      await api.adminDeleteProduct(id);
      showToast('Product deleted', 'success');
      await Promise.all([loadAll(), loadCategories()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await api.adminUpdateOrderStatus(orderId, status);
      showToast(`Order marked ${status}`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const maxCatRev = Math.max(1, ...((stats?.revenueByCategory || []).map((c) => c.revenue)));

  return (
    <div className="container">
      <div
        className="page-header"
        style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
      >
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <LayoutDashboard size={26} color="#059669" /> Admin Dashboard
          </h1>
          <p>Monitor revenue, manage orders, and update QuickMart inventory</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Add Product
        </button>
      </div>

      <div className="tabs" style={{ maxWidth: 420 }}>
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'orders', label: `Orders (${orders.length})` },
          { key: 'products', label: `Products (${products.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && !stats ? (
        <div className="skeleton" style={{ height: 240 }} />
      ) : (
        <>
          {tab === 'overview' && stats && (
            <>
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-label">Total Revenue</div>
                  <div className="kpi-val">{formatINR(stats.totalRevenue)}</div>
                  <div className="kpi-sub">Excluding cancelled orders</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Total Orders</div>
                  <div className="kpi-val">{stats.totalOrders}</div>
                  <div className="kpi-sub">{stats.activeOrders} active in fulfillment</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Catalog Products</div>
                  <div className="kpi-val">{stats.totalProducts}</div>
                  <div className="kpi-sub" style={{ color: stats.lowStockCount > 0 ? '#ea580c' : '#059669' }}>
                    {stats.lowStockCount} low stock alerts
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Registered Users</div>
                  <div className="kpi-val">{stats.totalUsers}</div>
                  <div className="kpi-sub">Customers & admins</div>
                </div>
              </div>

              <div className="charts-grid">
                <div className="card-box">
                  <h3>Revenue by Category</h3>
                  {(stats.revenueByCategory || []).length === 0 ? (
                    <p style={{ color: '#64748b', fontSize: 14 }}>No revenue data yet.</p>
                  ) : (
                    stats.revenueByCategory.map((row) => (
                      <div key={row.category} className="bar-row">
                        <div className="bar-meta">
                          <strong>{row.category}</strong>
                          <span>{formatINR(row.revenue)}</span>
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{ width: `${Math.max(4, (row.revenue / maxCatRev) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="card-box">
                  <h3>Orders by Status</h3>
                  {Object.entries(stats.ordersByStatus || {}).map(([status, count]) => {
                    const badge = STATUS_BADGE[status] || { label: status, cls: 'pill-info' };
                    return (
                      <div key={status} className="summary-line" style={{ padding: '6px 0' }}>
                        <span className={`pill ${badge.cls}`}>{badge.label}</span>
                        <strong>{count}</strong>
                      </div>
                    );
                  })}

                  {(stats.lowStockProducts || []).length > 0 && (
                    <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #f1f5f3' }}>
                      <h3 style={{ fontSize: 14, color: '#ea580c' }}>
                        <AlertTriangle size={15} /> Low Stock Items
                      </h3>
                      {stats.lowStockProducts.map((p) => (
                        <div key={p.id} className="summary-line" style={{ fontSize: 13 }}>
                          <span>{p.name}</span>
                          <strong style={{ color: '#dc2626' }}>{p.stock} left</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'orders' && (
            <div className="card-box">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
                <h3 style={{ margin: 0 }}>Manage Customer Orders</h3>
                <select
                  className="select-input"
                  style={{ width: 'auto' }}
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value)}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PLACED">Placed</option>
                  <option value="PACKING">Packing</option>
                  <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                  <option value="DELIVERED">Delivered</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Date</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td><strong>{o.orderNumber}</strong></td>
                        <td>
                          <div>{o.customerName}</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>{o.customerEmail}</div>
                        </td>
                        <td>{formatDate(o.createdAt)}</td>
                        <td>{(o.items || []).reduce((s, i) => s + i.quantity, 0)}</td>
                        <td><strong>{formatINR(o.total)}</strong></td>
                        <td>{o.paymentMethod} ({o.paymentStatus})</td>
                        <td>
                          <select
                            className="select-input"
                            style={{ width: 'auto', padding: '5px 8px', fontSize: 12.5 }}
                            value={o.status}
                            onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                          >
                            <option value="PLACED">Placed</option>
                            <option value="PACKING">Packing</option>
                            <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                            <option value="DELIVERED">Delivered</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div className="card-box">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Rating</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div className="prod-cell">
                            <div className="prod-cell-img">
                              <ProductImage src={p.imageUrl} alt={p.name} category={p.category} />
                            </div>
                            <div>
                              <strong>{p.name}</strong>
                              <div style={{ fontSize: 12, color: '#64748b' }}>
                                {p.brand} · {p.unit}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td><span className="pill pill-brand">{p.category}</span></td>
                        <td>
                          <strong>{formatINR(p.price)}</strong>
                          {p.originalPrice > p.price && (
                            <div style={{ fontSize: 11.5, color: '#94a3b8', textDecoration: 'line-through' }}>
                              {formatINR(p.originalPrice)}
                            </div>
                          )}
                        </td>
                        <td>
                          <span className={`pill ${p.stock <= 10 ? 'pill-danger' : 'pill-brand'}`}>
                            {p.stock}
                          </span>
                        </td>
                        <td>{Number(p.rating || 4.5).toFixed(1)}★</td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(p)}>
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              onClick={() => deleteProduct(p.id, p.name)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setModalOpen(false)}>
              <X size={16} />
            </button>
            <h2 style={{ marginBottom: 18 }}>{editingId ? 'Edit Product' : 'Add New Product'}</h2>

            <form onSubmit={saveProduct}>
              <div className="form-row-2">
                <div className="form-field">
                  <label>Product Name</label>
                  <input
                    className="text-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Category</label>
                  <select
                    className="select-input"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label>Brand</label>
                  <input
                    className="text-input"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Unit / Pack Size</label>
                  <input
                    className="text-input"
                    placeholder="1 unit / 500 g"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label>Selling Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className="text-input"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Original MRP (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className="text-input"
                    value={form.originalPrice}
                    onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label>Stock Quantity</label>
                  <input
                    type="number"
                    min={0}
                    className="text-input"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Badge (optional)</label>
                  <input
                    className="text-input"
                    placeholder="Bestseller, New, Hot Deal"
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-field">
                <label>Image URL</label>
                <input
                  className="text-input"
                  placeholder="https://images.unsplash.com/..."
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label>Description</label>
                <textarea
                  className="textarea-input"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18, fontSize: 14 }}>
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                />
                Feature this product on homepage
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
