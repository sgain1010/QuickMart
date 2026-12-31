import { Heart, Minus, Plus, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';
import ProductImage from './ProductImage';

export default function ProductCard({ product }) {
  const { addToCart, updateCartQuantity, getItemQuantity, toggleWishlist, wishlistIds } = useStore();
  const qty = getItemQuantity(product.id);
  const wishlisted = wishlistIds.includes(product.id);
  const outOfStock = product.stock <= 0;

  return (
    <article className="product-card">
      <div className="product-media">
        <Link to={`/product/${product.id}`}>
          <ProductImage src={product.imageUrl} alt={product.name} category={product.category} />
        </Link>
        <div className="product-badges">
          {product.discountPercent > 0 && (
            <span className="pill pill-discount">{product.discountPercent}% OFF</span>
          )}
          {product.badge && <span className="pill pill-badge">{product.badge}</span>}
        </div>
        <button
          type="button"
          className={`wishlist-fab ${wishlisted ? 'active' : ''}`}
          onClick={() => toggleWishlist(product.id)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart size={16} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-body">
        <div className="product-meta-row">
          <span className="product-cat">{product.category}</span>
          <span className="rating-chip">
            <Star size={11} fill="currentColor" />
            {Number(product.rating || 4.5).toFixed(1)}
          </span>
        </div>

        <Link to={`/product/${product.id}`} className="product-title">
          {product.name}
        </Link>
        <div className="product-unit">
          {product.brand ? `${product.brand} · ` : ''}
          {product.unit || '1 unit'}
        </div>

        <div className="product-footer">
          <div className="price-block">
            <span className="price-now">{formatINR(product.price)}</span>
            {product.originalPrice > product.price && (
              <span className="price-was">{formatINR(product.originalPrice)}</span>
            )}
          </div>

          {outOfStock ? (
            <button type="button" className="btn btn-outline btn-sm" disabled>
              Out of Stock
            </button>
          ) : qty > 0 ? (
            <div className="qty-stepper" aria-label="Quantity selector">
              <button
                type="button"
                onClick={() => updateCartQuantity(product.id, qty - 1)}
                aria-label="Decrease quantity"
              >
                <Minus size={14} />
              </button>
              <span>{qty}</span>
              <button
                type="button"
                onClick={() => updateCartQuantity(product.id, qty + 1)}
                aria-label="Increase quantity"
                disabled={qty >= product.stock}
              >
                <Plus size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => addToCart(product, 1)}
            >
              <Plus size={15} /> Add
            </button>
          )}
        </div>

        {!outOfStock && product.stock <= 10 && (
          <div className="low-stock-note">Only {product.stock} left — order soon!</div>
        )}
      </div>
    </article>
  );
}
