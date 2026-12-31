import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Undo2,
  Zap,
} from 'lucide-react';
import { api } from '../api/client';
import ProductCard from '../components/ProductCard';
import ProductImage from '../components/ProductImage';
import { useStore } from '../context/StoreContext';
import { formatDate, formatINR } from '../utils/format';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlistIds, user, openAuthModal, showToast } = useStore();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review form
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prod, revs] = await Promise.all([api.getProduct(id), api.getReviews(id)]);
      setProduct(prod);
      setReviews(revs || []);
      setQty(1);
      const relRes = await api.getProducts({ category: prod.category, size: 5 });
      setRelated((relRes?.items || []).filter((p) => p.id !== prod.id).slice(0, 4));
    } catch (err) {
      setError(err.message || 'Product not found');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    loadData();
  }, [loadData]);

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    setSubmittingReview(true);
    try {
      await api.addReview({ productId: product.id, rating, title, comment });
      showToast('Thanks for your review!', 'success');
      setTitle('');
      setComment('');
      setRating(5);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: 28 }}>
        <div className="detail-grid">
          <div className="skeleton" style={{ height: 360 }} />
          <div>
            <div className="skeleton" style={{ height: 28, width: '70%', marginBottom: 14 }} />
            <div className="skeleton" style={{ height: 18, width: '40%', marginBottom: 18 }} />
            <div className="skeleton" style={{ height: 70, marginBottom: 18 }} />
            <div className="skeleton" style={{ height: 48 }} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container" style={{ paddingTop: 40 }}>
        <div className="empty-state">
          <h3>Product not found</h3>
          <p>{error || 'This product may have been removed.'}</p>
          <Link to="/" className="btn btn-primary">Back to Store</Link>
        </div>
      </div>
    );
  }

  const wishlisted = wishlistIds.includes(product.id);
  const savings = Math.max(0, (product.originalPrice || product.price) - product.price);

  return (
    <div className="container">
      <nav className="breadcrumbs">
        <Link to="/">Home</Link>
        <ChevronRight size={14} />
        <span>{product.category}</span>
        <ChevronRight size={14} />
        <strong style={{ color: '#0f172a' }}>{product.name}</strong>
      </nav>

      <section className="detail-grid">
        <div className="detail-media">
          <ProductImage src={product.imageUrl} alt={product.name} category={product.category} />
          <div className="product-badges">
            {product.discountPercent > 0 && (
              <span className="pill pill-discount">{product.discountPercent}% OFF</span>
            )}
            {product.badge && <span className="pill pill-badge">{product.badge}</span>}
          </div>
        </div>

        <div className="detail-info">
          <div className="detail-brand-row">
            <span className="pill pill-brand">{product.category}</span>
            {product.brand && (
              <span style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>{product.brand}</span>
            )}
            <span className="rating-chip">
              <Star size={12} fill="currentColor" /> {Number(product.rating || 4.5).toFixed(1)} (
              {product.reviewCount || reviews.length} reviews)
            </span>
          </div>

          <h1>{product.name}</h1>
          <p style={{ color: '#475569', fontSize: 15, marginBottom: 6 }}>{product.description}</p>
          <div style={{ fontSize: 13, color: '#64748b' }}>
            Pack size: <strong style={{ color: '#0f172a' }}>{product.unit}</strong> · Stock:{' '}
            <strong style={{ color: product.stock > 10 ? '#059669' : '#dc2626' }}>
              {product.stock > 0 ? `${product.stock} available` : 'Out of stock'}
            </strong>
          </div>

          <div className="detail-price-box">
            <span className="detail-price">{formatINR(product.price)}</span>
            {product.originalPrice > product.price && (
              <>
                <span className="detail-original">{formatINR(product.originalPrice)}</span>
                <span className="detail-save">Save {formatINR(savings)} ({product.discountPercent}%)</span>
              </>
            )}
          </div>

          {product.highlights && product.highlights.length > 0 && (
            <ul className="detail-highlights">
              {product.highlights.map((h) => (
                <li key={h}>
                  <CheckCircle2 size={16} color="#059669" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="detail-actions">
            <div className="qty-stepper light" style={{ height: 46 }}>
              <button
                type="button"
                style={{ width: 38 }}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1}
              >
                <Minus size={15} />
              </button>
              <span style={{ minWidth: 32, fontSize: 15 }}>{qty}</span>
              <button
                type="button"
                style={{ width: 38 }}
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                disabled={qty >= product.stock}
              >
                <Plus size={15} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={product.stock <= 0}
              onClick={() => addToCart(product, qty)}
            >
              <ShoppingCart size={18} /> Add to Cart
            </button>

            <button
              type="button"
              className="btn btn-accent btn-lg"
              disabled={product.stock <= 0}
              onClick={async () => {
                await addToCart(product, qty);
                if (!user) {
                  openAuthModal('login');
                } else {
                  navigate('/checkout');
                }
              }}
            >
              <Zap size={17} /> Buy Now
            </button>

            <button
              type="button"
              className="btn btn-outline btn-lg"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
            >
              <Heart size={18} fill={wishlisted ? '#e11d48' : 'none'} color={wishlisted ? '#e11d48' : 'currentColor'} />
            </button>
          </div>

          <div className="detail-perks">
            <div className="perk-box"><Truck size={16} color="#059669" /> Free delivery ₹499+</div>
            <div className="perk-box"><ShieldCheck size={16} color="#059669" /> 100% genuine items</div>
            <div className="perk-box"><Undo2 size={16} color="#059669" /> Easy cancellations</div>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="panel">
        <div className="section-header" style={{ marginBottom: 4 }}>
          <div>
            <h2>Customer Reviews ({reviews.length})</h2>
            <p>Verified shopper feedback for {product.name}</p>
          </div>
        </div>

        <div className="reviews-layout">
          <div>
            {reviews.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: 14 }}>
                No reviews yet. Be the first to share your thoughts!
              </p>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="review-card">
                  <div className="review-head">
                    <div>
                      <strong>{r.userName}</strong>
                      <span style={{ fontSize: 12, color: '#64748b', marginLeft: 8 }}>
                        {formatDate(r.createdAt)}
                      </span>
                    </div>
                    <div className="stars">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          fill={i < r.rating ? '#f59e0b' : 'none'}
                          color={i < r.rating ? '#f59e0b' : '#cbd5e1'}
                        />
                      ))}
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{r.title}</div>
                  <p style={{ fontSize: 13.5, color: '#475569' }}>{r.comment}</p>
                </div>
              ))
            )}
          </div>

          <form className="card-box" style={{ marginBottom: 0, background: '#f8faf9' }} onSubmit={submitReview}>
            <h3>Write a Review</h3>
            <div className="form-field">
              <label>Your Rating</label>
              <div style={{ display: 'flex', gap: 6 }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 2,
                    }}
                    aria-label={`${star} star`}
                  >
                    <Star
                      size={24}
                      fill={star <= rating ? '#f59e0b' : 'none'}
                      color={star <= rating ? '#f59e0b' : '#cbd5e1'}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="form-field">
              <label>Headline</label>
              <input
                type="text"
                className="text-input"
                placeholder="e.g., Awesome quality!"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Review</label>
              <textarea
                className="textarea-input"
                rows={3}
                placeholder="Share what you liked or disliked..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submittingReview}>
              {user ? (submittingReview ? 'Submitting...' : 'Submit Review') : 'Sign In to Review'}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section style={{ marginTop: 34 }}>
          <div className="section-header">
            <div>
              <h2>You might also like</h2>
              <p>More top-rated picks in {product.category}</p>
            </div>
          </div>
          <div className="deals-grid">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
