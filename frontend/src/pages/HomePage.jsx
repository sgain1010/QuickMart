import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Flame,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Truck,
  Undo2,
  Zap,
} from 'lucide-react';
import { api } from '../api/client';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { CATEGORY_META } from '../utils/format';

export default function HomePage() {
  const { searchQuery, setSearchQuery, activeCategory, setActiveCategory, categories } = useStore();

  const [products, setProducts] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState('featured');

  const fetchDeals = useCallback(async () => {
    try {
      const res = await api.getProducts({ sort: 'discount', size: 4 });
      setDeals(res?.items || []);
    } catch {
      // handled by main fetch
    }
  }, []);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getProducts({
        search: searchQuery.trim() || undefined,
        category: activeCategory !== 'All' ? activeCategory : undefined,
        minPrice: minPrice !== '' ? Number(minPrice) : undefined,
        maxPrice: maxPrice !== '' ? Number(maxPrice) : undefined,
        minRating: minRating !== '' ? Number(minRating) : undefined,
        inStock: inStockOnly || undefined,
        sort,
        size: 60,
      });
      setProducts(res?.items || []);
    } catch (err) {
      setError(err.message || 'Unable to connect to QuickMart API.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, activeCategory, minPrice, maxPrice, minRating, inStockOnly, sort]);

  useEffect(() => {
    fetchDeals();
  }, [fetchDeals]);

  useEffect(() => {
    const t = setTimeout(fetchCatalog, 150);
    return () => clearTimeout(t);
  }, [fetchCatalog]);

  const resetFilters = () => {
    setActiveCategory('All');
    setSearchQuery('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setInStockOnly(false);
    setSort('featured');
  };

  const scrollToCatalog = (cat) => {
    if (cat) setActiveCategory(cat);
    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const hasFilters =
    activeCategory !== 'All' || searchQuery || minPrice || maxPrice || minRating || inStockOnly;

  const heroCats = ['Electronics', 'Groceries', 'Fashion', 'Sports & Fitness'];

  return (
    <div className="container">
      {/* Hero Banner */}
      <section className="hero">
        <div>
          <div className="hero-eyebrow">
            <Sparkles size={14} /> Flash Sale · Up to 40% Off Daily Essentials
          </div>
          <h1>Everything you need, delivered fast.</h1>
          <p>
            Shop curated electronics, farm-fresh groceries, trending fashion, home upgrades, and
            fitness gear — all backed by real-time inventory and express checkout.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-lg hero-btn-white"
              onClick={() => scrollToCatalog()}
            >
              Shop All Products <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="btn btn-lg hero-btn-ghost"
              onClick={() => {
                setSort('discount');
                scrollToCatalog('All');
              }}
            >
              <Flame size={17} /> View Top Deals
            </button>
          </div>
        </div>

        <div className="hero-cards">
          {heroCats.map((cat) => {
            const meta = CATEGORY_META[cat] || { emoji: '🛍️', subtitle: 'Explore' };
            return (
              <button
                key={cat}
                type="button"
                className="hero-mini-card"
                onClick={() => scrollToCatalog(cat)}
              >
                <div className="emoji">{meta.emoji}</div>
                <div className="label">{cat}</div>
                <div className="sub">{meta.subtitle}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Trust Strip */}
      <section className="trust-strip">
        <div className="trust-item">
          <div className="trust-icon"><Zap size={20} /></div>
          <div>
            <div className="title">Express Delivery</div>
            <div className="desc">Same-day dispatch on top picks</div>
          </div>
        </div>
        <div className="trust-item">
          <div className="trust-icon"><Truck size={20} /></div>
          <div>
            <div className="title">Free Over ₹499</div>
            <div className="desc">No hidden handling fees</div>
          </div>
        </div>
        <div className="trust-item">
          <div className="trust-icon"><ShieldCheck size={20} /></div>
          <div>
            <div className="title">Secure Payments</div>
            <div className="desc">UPI, Cards & Cash on Delivery</div>
          </div>
        </div>
        <div className="trust-item">
          <div className="trust-icon"><Undo2 size={20} /></div>
          <div>
            <div className="title">Easy Returns</div>
            <div className="desc">Hassle-free cancellations</div>
          </div>
        </div>
      </section>

      {/* Backend connection alert */}
      {error && (
        <div className="alert alert-error" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} />
            <span>
              <strong>Backend unreachable:</strong> {error}. Make sure MongoDB and the Spring Boot
              server are running on port 8080.
            </span>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => { fetchCatalog(); fetchDeals(); }}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {/* Top Flash Deals */}
      {deals.length > 0 && !searchQuery && activeCategory === 'All' && (
        <section>
          <div className="section-header">
            <div>
              <h2>
                <Flame size={22} color="#f97316" style={{ verticalAlign: '-4px', marginRight: 6 }} />
                Today&apos;s Biggest Deals
              </h2>
              <p>Handpicked savings across our highest-rated essentials</p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setSort('discount');
                scrollToCatalog('All');
              }}
            >
              See all deals <ArrowRight size={14} />
            </button>
          </div>
          <div className="deals-grid">
            {deals.map((p) => (
              <ProductCard key={`deal-${p.id}`} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Main Catalog */}
      <section id="catalog-section" style={{ scrollMarginTop: 140 }}>
        <div className="section-header">
          <div>
            <h2>{activeCategory === 'All' ? 'Explore All Products' : activeCategory}</h2>
            <p>
              {searchQuery
                ? `Showing results for "${searchQuery}"`
                : 'Filter by category, price, or rating to find exactly what you want'}
            </p>
          </div>
        </div>

        <div className="catalog-layout">
          {/* Sidebar Filters */}
          <aside className="filter-sidebar">
            <div className="filter-head">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <SlidersHorizontal size={16} color="#059669" /> Filters
              </h3>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#059669',
                    fontSize: 12.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <RotateCcw size={12} /> Reset
                </button>
              )}
            </div>

            <div className="filter-group">
              <span className="filter-label">Category</span>
              <div className="filter-radio-list">
                <label className="filter-option">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="radio"
                      name="category"
                      checked={activeCategory === 'All'}
                      onChange={() => setActiveCategory('All')}
                    />
                    All Categories
                  </span>
                </label>
                {categories.map((c) => (
                  <label key={c.name} className="filter-option">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="radio"
                        name="category"
                        checked={activeCategory === c.name}
                        onChange={() => setActiveCategory(c.name)}
                      />
                      {c.name}
                    </span>
                    <span style={{ fontSize: 12, color: '#94a3b8' }}>{c.count}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <span className="filter-label">Price Range (₹)</span>
              <div className="price-inputs">
                <input
                  type="number"
                  className="text-input"
                  placeholder="Min"
                  min={0}
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                />
                <input
                  type="number"
                  className="text-input"
                  placeholder="Max"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
              </div>
            </div>

            <div className="filter-group">
              <span className="filter-label">Customer Rating</span>
              <div className="filter-radio-list">
                {[
                  { label: 'Any rating', val: '' },
                  { label: '4.5★ & above', val: '4.5' },
                  { label: '4.0★ & above', val: '4.0' },
                ].map((opt) => (
                  <label key={opt.label} className="filter-option">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="radio"
                        name="rating"
                        checked={minRating === opt.val}
                        onChange={() => setMinRating(opt.val)}
                      />
                      {opt.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <label className="filter-option" style={{ fontWeight: 600 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                  />
                  In stock only
                </span>
              </label>
            </div>
          </aside>

          {/* Product Grid */}
          <div>
            <div className="catalog-toolbar">
              <div className="catalog-count">
                Showing <strong>{products.length}</strong> product{products.length === 1 ? '' : 's'}
                {activeCategory !== 'All' && (
                  <>
                    {' '}in <strong>{activeCategory}</strong>
                  </>
                )}
              </div>

              <div className="sort-select">
                <span>Sort by:</span>
                <select
                  className="select-input"
                  style={{ width: 'auto', padding: '7px 12px', fontSize: 13.5 }}
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="featured">Featured</option>
                  <option value="discount">Biggest Discount</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                  <option value="newest">Newest First</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="product-grid">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="product-card" style={{ padding: 14 }}>
                    <div className="skeleton" style={{ height: 180, marginBottom: 12 }} />
                    <div className="skeleton" style={{ height: 14, width: '45%', marginBottom: 8 }} />
                    <div className="skeleton" style={{ height: 18, marginBottom: 6 }} />
                    <div className="skeleton" style={{ height: 14, width: '60%', marginBottom: 14 }} />
                    <div className="skeleton" style={{ height: 34 }} />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <Sparkles size={24} />
                </div>
                <h3>No matching products found</h3>
                <p>Try adjusting your search query, category, or price filters.</p>
                <button type="button" className="btn btn-primary" onClick={resetFilters}>
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="product-grid">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
