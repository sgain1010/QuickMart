import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export default function WishlistPage() {
  const { user, wishlistProducts, openAuthModal } = useStore();

  if (!user) {
    return (
      <div className="container" style={{ paddingTop: 40 }}>
        <div className="empty-state">
          <div className="empty-icon"><Heart size={26} /></div>
          <h3>Sign in to view your wishlist</h3>
          <p>Save products you love and add them to your cart anytime.</p>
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
        <h1>Saved Wishlist ({wishlistProducts.length})</h1>
        <p>Your curated picks ready whenever you are</p>
      </div>

      {wishlistProducts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><Heart size={26} /></div>
          <h3>No saved items yet</h3>
          <p>Tap the heart icon on any product to save it here.</p>
          <Link to="/" className="btn btn-primary">Explore Products</Link>
        </div>
      ) : (
        <div className="deals-grid">
          {wishlistProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
