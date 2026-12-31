import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Package, RotateCcw, XCircle } from 'lucide-react';
import { api } from '../api/client';
import ProductImage from '../components/ProductImage';
import { useStore } from '../context/StoreContext';
import { formatDate, formatINR, ORDER_STEPS, STATUS_BADGE } from '../utils/format';

export default function OrdersPage() {
  const { user, openAuthModal, addToCart, showToast } = useStore();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.getOrders();
      setOrders(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCancel = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await api.cancelOrder(orderId);
      showToast('Order cancelled and stock restored', 'success');
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReorder = async (order) => {
    for (const item of order.items || []) {
      await addToCart(
        {
          id: item.productId,
          name: item.name,
          imageUrl: item.imageUrl,
          category: item.category,
          unit: item.unit,
          price: item.price,
          originalPrice: item.price,
          stock: 99,
        },
        item.quantity
      );
    }
  };

  if (!user) {
    return (
      <div className="container" style={{ paddingTop: 40 }}>
        <div className="empty-state">
          <div className="empty-icon"><Package size={26} /></div>
          <h3>Sign in to view your orders</h3>
          <p>Track deliveries, reorder favorites, and manage cancellations.</p>
          <button type="button" className="btn btn-primary" onClick={() => openAuthModal('login')}>
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1>My Orders</h1>
        <p>Live tracking and order history for {user.email}</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="skeleton" style={{ height: 220 }} />
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><Package size={26} /></div>
          <h3>No orders yet</h3>
          <p>When you place an order, you can track it right here.</p>
          <Link to="/" className="btn btn-primary">Start Shopping</Link>
        </div>
      ) : (
        orders.map((order) => {
          const badge = STATUS_BADGE[order.status] || { label: order.status, cls: 'pill-info' };
          const stepIndex = ORDER_STEPS.findIndex((s) => s.key === order.status);
          const canCancel = order.status === 'PLACED' || order.status === 'PACKING';

          return (
            <article key={order.id} className="order-card">
              <div className="order-top">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 16 }}>{order.orderNumber}</strong>
                    <span className={`pill ${badge.cls}`}>{badge.label}</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 3 }}>
                    Placed {formatDate(order.createdAt)} · {order.paymentMethod} ({order.paymentStatus})
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 19, fontWeight: 800 }}>{formatINR(order.total)}</div>
                  {order.discount > 0 && (
                    <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>
                      Saved {formatINR(order.discount)} ({order.promoCode})
                    </div>
                  )}
                </div>
              </div>

              {order.status !== 'CANCELLED' && (
                <div className="order-tracker">
                  {ORDER_STEPS.map((s, idx) => {
                    const isDone = idx < stepIndex || order.status === 'DELIVERED';
                    const isCurrent = idx === stepIndex && order.status !== 'DELIVERED';
                    return (
                      <div
                        key={s.key}
                        className={`track-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
                      >
                        <div className="track-dot">
                          {isDone ? <Check size={14} /> : idx + 1}
                        </div>
                        <div className="track-label">{s.label}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="order-items-mini">
                {(order.items || []).map((item) => (
                  <Link
                    key={`${order.id}-${item.productId}`}
                    to={`/product/${item.productId}`}
                    className="order-item-chip"
                  >
                    <ProductImage src={item.imageUrl} alt={item.name} category={item.category} />
                    <span>
                      <strong>{item.quantity}×</strong> {item.name}
                    </span>
                  </Link>
                ))}
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  paddingTop: 12,
                  borderTop: '1px solid #f1f5f3',
                }}
              >
                <span style={{ fontSize: 12.5, color: '#64748b' }}>
                  Delivering to: <strong style={{ color: '#0f172a' }}>{order.shippingAddress}</strong>
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => handleReorder(order)}
                  >
                    <RotateCcw size={14} /> Reorder
                  </button>
                  {canCancel && (
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => handleCancel(order.id)}
                    >
                      <XCircle size={14} /> Cancel
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
