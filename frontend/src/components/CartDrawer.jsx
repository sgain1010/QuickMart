import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { FREE_DELIVERY_THRESHOLD, formatINR } from '../utils/format';
import ProductImage from './ProductImage';

export default function CartDrawer() {
  const {
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    user,
    openAuthModal,
  } = useStore();
  const navigate = useNavigate();

  if (!cartDrawerOpen) return null;

  const items = cart?.items || [];
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - (cart?.subtotal || 0));
  const progress = Math.min(100, ((cart?.subtotal || 0) / FREE_DELIVERY_THRESHOLD) * 100);

  const handleCheckout = () => {
    setCartDrawerOpen(false);
    if (!user) {
      openAuthModal('login');
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="overlay" onClick={() => setCartDrawerOpen(false)}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Shopping cart">
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShoppingBag size={20} color="#059669" />
            <h3 style={{ fontSize: 18 }}>Your Cart ({cart.itemCount || 0})</h3>
          </div>
          <button
            type="button"
            className="icon-btn"
            style={{ width: 36, height: 36, padding: 0, justifyContent: 'center' }}
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {items.length === 0 ? (
            <div className="empty-state" style={{ marginTop: 28, borderStyle: 'solid' }}>
              <div className="empty-icon">
                <ShoppingBag size={26} />
              </div>
              <h3>Your cart is empty</h3>
              <p>Add fresh groceries, electronics, or daily essentials to get started.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/');
                }}
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <>
              <div className="delivery-bar">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                  <Truck size={16} />
                  {remaining > 0 ? (
                    <span>
                      Add <strong>{formatINR(remaining)}</strong> more for <strong>FREE delivery</strong>
                    </span>
                  ) : (
                    <span>Unlocked FREE express delivery on this order!</span>
                  )}
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
              </div>

              {items.map((item) => (
                <div key={item.productId} className="cart-item">
                  <div className="cart-item-img">
                    <ProductImage src={item.imageUrl} alt={item.name} category={item.category} />
                  </div>
                  <div className="cart-item-info">
                    <div className="cart-item-title">{item.name}</div>
                    <div className="cart-item-meta">
                      {item.unit} · {formatINR(item.price)} each
                    </div>
                    <div className="cart-item-bottom">
                      <div className="qty-stepper light" style={{ height: 32 }}>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                          aria-label="Decrease"
                        >
                          <Minus size={13} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                          aria-label="Increase"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <strong>{formatINR(item.price * item.quantity)}</strong>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId)}
                          style={{ border: 'none', background: 'transparent', color: '#94a3b8', display: 'grid' }}
                          aria-label="Remove item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            <div className="summary-line">
              <span>Subtotal</span>
              <span>{formatINR(cart.subtotal)}</span>
            </div>
            {cart.productSavings > 0 && (
              <div className="summary-line savings">
                <span>You save on MRP</span>
                <span>−{formatINR(cart.productSavings)}</span>
              </div>
            )}
            <div className="summary-line">
              <span>Delivery Fee</span>
              <span>{cart.deliveryFee === 0 ? 'FREE' : formatINR(cart.deliveryFee)}</span>
            </div>
            <div className="summary-line total">
              <span>Total</span>
              <span>{formatINR(cart.total)}</span>
            </div>
            <button type="button" className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={handleCheckout}>
              {user ? 'Proceed to Checkout' : 'Sign In & Checkout'}
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
