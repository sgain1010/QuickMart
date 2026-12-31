import { useState } from 'react';
import { CATEGORY_META } from '../utils/format';

export default function ProductImage({ src, alt, category, className = '' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const meta = CATEGORY_META[category] || {
      emoji: '🛍️',
      bg: 'linear-gradient(135deg,#065f46,#059669)',
    };
    return (
      <div className={`img-fallback ${className}`} style={{ background: meta.bg }}>
        <span className="fb-emoji">{meta.emoji}</span>
        <span>{category || 'QuickMart'}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
