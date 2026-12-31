import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  User,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../api/client';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';
import ProductImage from './ProductImage';

export default function Navbar() {
  const {
    user,
    cart,
    wishlistIds,
    categories,
    setCartDrawerOpen,
    openAuthModal,
    logout,
    searchQuery,
    setSearchQuery,
    activeCategory,
    setActiveCategory,
  } = useStore();

  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showDrop, setShowDrop] = useState(false);
  const searchRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowDrop(false);
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .getProducts({ search: q, size: 5 })
        .then((res) => setSuggestions(res?.items || []))
        .catch(() => setSuggestions([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowDrop(false);
    if (location.pathname !== '/') navigate('/');
    setTimeout(() => {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const selectCategory = (cat) => {
    setActiveCategory(cat);
    if (location.pathname !== '/') navigate('/');
    setTimeout(() => {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const catNames = ['All', ...categories.map((c) => c.name)];

  return (
    <>
      <div className="announcement-bar">
        <Zap size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
        Free express delivery on orders above <strong>₹499</strong> · New shoppers get 15% off with{' '}
        <strong>WELCOME15</strong>
      </div>
      <header className="navbar-wrap">
        <div className="container">
          <div className="navbar">
            <Link
              to="/"
              className="logo"
              onClick={() => {
                setActiveCategory('All');
                setSearchQuery('');
              }}
            >
              <div className="logo-mark">
                <ShoppingBag size={20} strokeWidth={2.4} />
              </div>
              <div className="logo-text">
                <span className="logo-name">
                  Quick<span>Mart</span>
                </span>
                <span className="logo-tag">Express Shopping</span>
              </div>
            </Link>

            <form className="nav-search" onSubmit={handleSearchSubmit} ref={searchRef}>
              <div className="nav-search-box">
                <Search size={18} color="#64748b" />
                <input
                  type="text"
                  placeholder="Search headphones, avocados, sneakers, coffee..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowDrop(true);
                  }}
                  onFocus={() => setShowDrop(true)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSuggestions([]);
                    }}
                    style={{ border: 'none', background: 'transparent', color: '#64748b', display: 'grid' }}
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              {showDrop && suggestions.length > 0 && (
                <div className="search-dropdown">
                  {suggestions.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}`}
                      className="search-suggestion"
                      onClick={() => setShowDrop(false)}
                    >
                      <div className="search-suggestion-img">
                        <ProductImage src={p.imageUrl} alt={p.name} category={p.category} />
                      </div>
                      <div className="search-suggestion-info">
                        <div className="search-suggestion-name">{p.name}</div>
                        <div className="search-suggestion-meta">
                          {p.category} · {p.unit}
                        </div>
                      </div>
                      <div className="search-suggestion-price">{formatINR(p.price)}</div>
                    </Link>
                  ))}
                </div>
              )}
            </form>

            <div className="nav-actions">
              <Link to="/wishlist" className="icon-btn" title="Wishlist">
                <Heart size={18} />
                <span className="hide-sm">Wishlist</span>
                {wishlistIds.length > 0 && <span className="badge-count">{wishlistIds.length}</span>}
              </Link>

              {user ? (
                <div className="user-menu-wrap" ref={menuRef}>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setMenuOpen((o) => !o)}
                  >
                    <User size={18} />
                    <span className="hide-sm">{user.name.split(' ')[0]}</span>
                    <ChevronDown size={14} />
                  </button>
                  {menuOpen && (
                    <div className="user-menu-dropdown">
                      <div className="user-menu-header">
                        <div className="name">{user.name}</div>
                        <div className="email">{user.email}</div>
                      </div>
                      <Link to="/profile" className="menu-item" onClick={() => setMenuOpen(false)}>
                        <User size={16} /> My Profile
                      </Link>
                      <Link to="/orders" className="menu-item" onClick={() => setMenuOpen(false)}>
                        <Package size={16} /> My Orders
                      </Link>
                      <Link to="/wishlist" className="menu-item" onClick={() => setMenuOpen(false)}>
                        <Heart size={16} /> Wishlist
                      </Link>
                      {user.role === 'ADMIN' && (
                        <Link to="/admin" className="menu-item" onClick={() => setMenuOpen(false)}>
                          <LayoutDashboard size={16} /> Admin Dashboard
                        </Link>
                      )}
                      <button
                        type="button"
                        className="menu-item danger"
                        onClick={() => {
                          setMenuOpen(false);
                          logout();
                          navigate('/');
                        }}
                      >
                        <LogOut size={16} /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button type="button" className="icon-btn" onClick={() => openAuthModal('login')}>
                  <User size={18} />
                  <span>Sign In</span>
                </button>
              )}

              <button
                type="button"
                className="cart-btn"
                onClick={() => setCartDrawerOpen(true)}
                aria-label="Open shopping cart"
              >
                <ShoppingCart size={18} />
                <span>{cart.itemCount || 0}</span>
                {cart.subtotal > 0 && (
                  <>
                    <span className="cart-btn-divider hide-sm" />
                    <span className="hide-sm">{formatINR(cart.total)}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="cat-strip">
          <div className="container">
            <div className="cat-strip-inner">
              {catNames.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`cat-pill ${activeCategory === cat && location.pathname === '/' ? 'active' : ''}`}
                  onClick={() => selectCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
