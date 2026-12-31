import { useEffect, useState } from 'react';
import { Save, User } from 'lucide-react';
import { api } from '../api/client';
import { useStore } from '../context/StoreContext';

export default function ProfilePage() {
  const { user, setUser, openAuthModal, showToast } = useStore();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || '',
        state: user.state || '',
        postalCode: user.postalCode || '',
      });
    }
  }, [user]);

  if (!user) {
    return (
      <div className="container" style={{ paddingTop: 40 }}>
        <div className="empty-state">
          <div className="empty-icon"><User size={26} /></div>
          <h3>Sign in to manage your profile</h3>
          <p>Update your saved shipping address and contact details.</p>
          <button type="button" className="btn btn-primary" onClick={() => openAuthModal('login')}>
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateProfile(form);
      setUser(updated);
      showToast('Profile updated successfully', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 680 }}>
      <div className="page-header">
        <h1>My Profile</h1>
        <p>{user.email} · Role: <strong style={{ color: '#059669' }}>{user.role}</strong></p>
      </div>

      <form className="card-box" onSubmit={handleSave}>
        <div className="form-row-2">
          <div className="form-field">
            <label>Full Name</label>
            <input
              type="text"
              className="text-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label>Phone Number</label>
            <input
              type="tel"
              className="text-input"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
        </div>

        <div className="form-field">
          <label>Default Delivery Address</label>
          <input
            type="text"
            className="text-input"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>

        <div className="form-row-2">
          <div className="form-field">
            <label>City</label>
            <input
              type="text"
              className="text-input"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>State</label>
            <input
              type="text"
              className="text-input"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />
          </div>
        </div>

        <div className="form-field" style={{ maxWidth: 220 }}>
          <label>Postal Code</label>
          <input
            type="text"
            className="text-input"
            value={form.postalCode}
            onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
