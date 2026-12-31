import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  MapPin,
  ShoppingBag,
  Smartphone,
  Tag,
} from 'lucide-react';
import { api } from '../api/client';
import ProductImage from '../components/ProductImage';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';

export default function CheckoutPage() {
  const { user, cart, setCart, openAuthModal, showToast } = useStore();
  const navigate = useNavigate();

  const [fullAddress, setFullAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoMessage, setPromoMessage] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    if (user) {
      setFullAddress(user.address || '');
      setCity(user.city || '');
      setState(user.state || '');
      setPostalCode(user.postalCode || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  if (!user) {
    return (
      <div className="container" style={{ paddingTop: 40 }}>
        <div className="empty-state">
          <h3>Sign in to complete checkout</h3>
          <p>Your cart items will be saved and synced automatically when you sign in.</p>
          <button type="button" className="btn btn-primary" onClick={() => openAuthModal('login')}>
            Sign In / Register
          </button>
        </div>
      </div>
    );
  }

  if (placedOrder) {
    return (
      <div className="container" style={{ paddingTop: 40 }}>
        <div className="card-box" style={{ maxWidth: 620, margin: '0 auto', textAlign: 'center', padding: 36 }}>
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: '50%',
              background: '#ecfdf5',
              color: '#059669',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto 16px',
            }}
          >
            <CheckCircle2 size={38} />
          </div>
          <h1 style={{ fontSize: 28, marginBottom: 8 }}>Order Confirmed!</h1>
          <p style={{ color: '#475569', marginBottom: 20 }}>
            Thank you for shopping with QuickMart. Your order{' '}
            <strong style={{ color: '#059669' }}>{placedOrder.orderNumber}</strong> is being prepared.
          </p>

          <div
            style={{
              background: '#f8faf9',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              padding: 16,
              textAlign: 'left',
              marginBottom: 22,
              fontSize: 14,
            }}
          >
            <div className="summary-line">
              <span>Total Paid / Payable</span>
              <strong>{formatINR(placedOrder.total)}</strong>
            </div>
            <div className="summary-line">
              <span>Payment Method</span>
              <span>{placedOrder.paymentMethod} ({placedOrder.paymentStatus})</span>
            </div>
            <div className="summary-line" style={{ marginBottom: 0 }}>
              <span>Delivery Address</span>
              <span style={{ maxWidth: 320, textAlign: 'right' }}>{placedOrder.shippingAddress}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/orders" className="btn btn-primary btn-lg">Track My Order</Link>
            <Link to="/" className="btn btn-outline btn-lg">Continue Shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  const items = cart?.items || [];
  if (items.length === 0) {
    return (
      <div className="container" style={{ paddingTop: 40 }}>
        <div className="empty-state">
          <div className="empty-icon"><ShoppingBag size={26} /></div>
          <h3>Your cart is empty</h3>
          <p>Add some items before heading to checkout.</p>
          <Link to="/" className="btn btn-primary">Browse Products</Link>
        </div>
      </div>
    );
  }

  const applyPromo = async (codeOverride) => {
    const code = (codeOverride !== undefined ? codeOverride : promoCode).trim().toUpperCase();
    if (!code) return;
    setPromoCode(code);
    try {
      const res = await api.validatePromo(code, cart.subtotal);
      setPromoMessage(res.message);
      if (res.valid) {
        setAppliedPromo(res);
        showToast(res.message, 'success');
      } else {
        setAppliedPromo(null);
      }
    } catch (err) {
      setPromoMessage(err.message);
      setAppliedPromo(null);
    }
  };

  const discount = appliedPromo?.valid ? appliedPromo.discount : 0;
  const finalTotal = Math.max(0, cart.subtotal - discount + cart.deliveryFee);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const shippingAddress = [fullAddress, city, state, postalCode].filter(Boolean).join(', ');
    if (shippingAddress.length < 8) {
      setError('Please fill in your complete delivery address.');
      return;
    }
    setPlacing(true);
    try {
      const order = await api.placeOrder({
        shippingAddress,
        phone,
        paymentMethod,
        promoCode: appliedPromo?.valid ? appliedPromo.code : '',
      });
      setPlacedOrder(order);
      setCart({
        items: [],
        itemCount: 0,
        subtotal: 0,
        productSavings: 0,
        deliveryFee: 0,
        total: 0,
      });
      showToast(`Order ${order.orderNumber} placed!`, 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1>Checkout</h1>
        <p>Complete your delivery details and choose your preferred payment method</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="checkout-grid" onSubmit={handleSubmit}>
        <div>
          <div className="card-box">
            <h2><MapPin size={18} color="#059669" /> Delivery Address</h2>
            <div className="form-field">
              <label>Street Address / Apartment</label>
              <input
                type="text"
                className="text-input"
                placeholder="18 Lakeview Residency, Indiranagar"
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                required
              />
            </div>
            <div className="form-row-2">
              <div className="form-field">
                <label>City</label>
                <input
                  type="text"
                  className="text-input"
                  placeholder="Bengaluru"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label>State</label>
                <input
                  type="text"
                  className="text-input"
                  placeholder="Karnataka"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="form-row-2">
              <div className="form-field">
                <label>PIN / Postal Code</label>
                <input
                  type="text"
                  className="text-input"
                  placeholder="560038"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label>Contact Phone</label>
                <input
                  type="tel"
                  className="text-input"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          <div className="card-box">
            <h2><CreditCard size={18} color="#059669" /> Payment Method</h2>
            <div className="payment-options">
              {[
                { key: 'UPI', label: 'UPI / Instant', icon: Smartphone, note: 'GPay, PhonePe, Paytm' },
                { key: 'CARD', label: 'Debit / Credit Card', icon: CreditCard, note: 'Visa, Mastercard, RuPay' },
                { key: 'COD', label: 'Cash on Delivery', icon: Banknote, note: 'Pay when delivered' },
              ].map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    className={`pay-option ${paymentMethod === opt.key ? 'active' : ''}`}
                    onClick={() => setPaymentMethod(opt.key)}
                  >
                    <Icon size={22} />
                    <div className="label">{opt.label}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>{opt.note}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div>
          <div className="card-box">
            <h2>Order Summary ({cart.itemCount} items)</h2>
            <div style={{ maxHeight: 260, overflowY: 'auto', marginBottom: 16 }}>
              {items.map((item) => (
                <div
                  key={item.productId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 0',
                    borderBottom: '1px solid #f1f5f3',
                  }}
                >
                  <div style={{ width: 46, height: 46, borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                    <ProductImage src={item.imageUrl} alt={item.name} category={item.category} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      Qty {item.quantity} × {formatINR(item.price)}
                    </div>
                  </div>
                  <strong style={{ fontSize: 13.5 }}>{formatINR(item.price * item.quantity)}</strong>
                </div>
              ))}
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12.5, fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
                <Tag size={13} color="#059669" /> Apply Promo Code
              </label>
              <div className="promo-row">
                <input
                  type="text"
                  className="text-input"
                  placeholder="Enter code (e.g. WELCOME15)"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                />
                <button type="button" className="btn btn-outline" onClick={() => applyPromo()}>
                  Apply
                </button>
              </div>
              <div className="promo-chips">
                {['WELCOME15', 'SAVE10', 'QUICK50'].map((c) => (
                  <button key={c} type="button" className="promo-chip" onClick={() => applyPromo(c)}>
                    {c}
                  </button>
                ))}
              </div>
              {promoMessage && (
                <div style={{ fontSize: 12.5, fontWeight: 600, color: appliedPromo?.valid ? '#059669' : '#dc2626', marginBottom: 10 }}>
                  {promoMessage}
                </div>
              )}
            </div>

            <div className="summary-line">
              <span>Subtotal</span>
              <span>{formatINR(cart.subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="summary-line savings">
                <span>Promo ({appliedPromo.code})</span>
                <span>−{formatINR(discount)}</span>
              </div>
            )}
            <div className="summary-line">
              <span>Delivery Fee</span>
              <span>{cart.deliveryFee === 0 ? 'FREE' : formatINR(cart.deliveryFee)}</span>
            </div>
            <div className="summary-line total">
              <span>Total Payable</span>
              <span>{formatINR(finalTotal)}</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              disabled={placing}
            >
              {placing ? 'Placing Order...' : `Place Order · ${formatINR(finalTotal)}`}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              style={{ width: '100%', marginTop: 10 }}
              onClick={() => navigate('/')}
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
