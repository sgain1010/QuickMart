import { useState } from 'react';
import { AlertCircle, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { api } from '../api/client';
import { useStore } from '../context/StoreContext';

export default function AuthModal() {
  const { authModal, closeAuthModal, openAuthModal, handleAuthSuccess } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!authModal.open) return null;

  const isLogin = authModal.tab === 'login';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = isLogin
        ? await api.login({ email, password })
        : await api.register({ name, email, phone, password });
      await handleAuthSuccess(data);
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (role) => {
    openAuthModal('login');
    setError('');
    if (role === 'admin') {
      setEmail('admin@quickmart.com');
      setPassword('Admin@123');
    } else {
      setEmail('user@quickmart.com');
      setPassword('User@123');
    }
  };

  return (
    <div className="modal-backdrop" onClick={closeAuthModal}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={closeAuthModal} aria-label="Close modal">
          <X size={16} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="logo-mark" style={{ width: 34, height: 34 }}>
            <ShoppingBag size={18} />
          </div>
          <div>
            <h2 style={{ fontSize: 20 }}>{isLogin ? 'Welcome back' : 'Create account'}</h2>
            <p style={{ fontSize: 13, color: '#64748b' }}>
              {isLogin ? 'Sign in to access your cart & orders' : 'Join QuickMart for express delivery'}
            </p>
          </div>
        </div>

        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${isLogin ? 'active' : ''}`}
            onClick={() => {
              setError('');
              openAuthModal('login');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`tab-btn ${!isLogin ? 'active' : ''}`}
            onClick={() => {
              setError('');
              openAuthModal('register');
            }}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={submit}>
          {!isLogin && (
            <div className="form-field">
              <label>Full Name</label>
              <input
                type="text"
                className="text-input"
                placeholder="Aarav Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-field">
            <label>Email Address</label>
            <input
              type="email"
              className="text-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {!isLogin && (
            <div className="form-field">
              <label>Phone Number (optional)</label>
              <input
                type="tel"
                className="text-input"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          )}

          <div className="form-field">
            <label>Password</label>
            <input
              type="password"
              className="text-input"
              placeholder={isLogin ? 'Enter password' : 'Minimum 6 characters'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Please wait...' : isLogin ? 'Sign In' : 'Create QuickMart Account'}
          </button>
        </form>

        <div className="demo-box">
          <div className="demo-box-title">Quick Demo Credentials</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => quickFill('user')}>
              <User size={14} /> Customer Demo
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => quickFill('admin')}>
              <ShieldCheck size={14} /> Admin Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
