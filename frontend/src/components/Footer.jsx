import { ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const { setActiveCategory, openAuthModal } = useStore();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="logo" style={{ marginBottom: 14 }}>
              <div className="logo-mark">
                <ShoppingBag size={20} />
              </div>
              <div className="logo-text">
                <span className="logo-name" style={{ color: '#fff' }}>
                  Quick<span style={{ color: '#34d399' }}>Mart</span>
                </span>
                <span className="logo-tag" style={{ color: '#94a3b8' }}>
                  Express Shopping
                </span>
              </div>
            </div>
            <p style={{ fontSize: 13.5, maxWidth: 320, color: '#94a3b8' }}>
              Your modern one-stop marketplace for electronics, farm-fresh groceries, fashion, home
              essentials, beauty, and fitness gear — powered by React, Spring Boot & MongoDB.
            </p>
          </div>

          <div>
            <h4>Shop Categories</h4>
            <ul>
              {['Electronics', 'Groceries', 'Fashion', 'Home & Kitchen', 'Beauty & Care', 'Sports & Fitness'].map(
                (cat) => (
                  <li key={cat}>
                    <Link to="/" onClick={() => setActiveCategory(cat)}>
                      {cat}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>

          <div>
            <h4>Your Account</h4>
            <ul>
              <li><Link to="/orders">My Orders</Link></li>
              <li><Link to="/wishlist">Saved Wishlist</Link></li>
              <li><Link to="/profile">Profile & Address</Link></li>
              <li>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  style={{ background: 'none', border: 'none', color: 'inherit', padding: 0 }}
                >
                  Sign In / Register
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4>Active Promo Codes</h4>
            <ul>
              <li><strong style={{ color: '#34d399' }}>WELCOME15</strong> — 15% off (up to ₹300)</li>
              <li><strong style={{ color: '#34d399' }}>SAVE10</strong> — 10% off on ₹300+</li>
              <li><strong style={{ color: '#34d399' }}>QUICK50</strong> — Flat ₹50 off on ₹250+</li>
              <li>Free delivery on orders ₹499+</li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 QuickMart Commerce. Built with React + Vite, Java Spring Boot & MongoDB.</span>
          <span>Express Fulfillment · Secure JWT Auth</span>
        </div>
      </div>
    </footer>
  );
}
