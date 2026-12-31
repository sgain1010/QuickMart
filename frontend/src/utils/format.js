export function formatINR(amount) {
  const num = Number(amount || 0);
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export const CATEGORY_META = {
  Electronics: { emoji: '🎧', bg: 'linear-gradient(135deg,#0f172a,#1e3a8a)', subtitle: 'Audio & Gadgets' },
  Groceries: { emoji: '🥑', bg: 'linear-gradient(135deg,#065f46,#10b981)', subtitle: 'Fresh & Organic' },
  Fashion: { emoji: '👟', bg: 'linear-gradient(135deg,#7c2d12,#ea580c)', subtitle: 'Style & Footwear' },
  'Home & Kitchen': { emoji: '☕', bg: 'linear-gradient(135deg,#451a03,#b45309)', subtitle: 'Living & Brewing' },
  'Beauty & Care': { emoji: '✨', bg: 'linear-gradient(135deg,#831843,#db2777)', subtitle: 'Skin & Grooming' },
  'Sports & Fitness': { emoji: '🏋️', bg: 'linear-gradient(135deg,#134e4a,#0d9488)', subtitle: 'Active Gear' },
};

export const ORDER_STEPS = [
  { key: 'PLACED', label: 'Order Placed' },
  { key: 'PACKING', label: 'Packing' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export const STATUS_BADGE = {
  PLACED: { label: 'Placed', cls: 'pill-info' },
  PACKING: { label: 'Packing', cls: 'pill-warning' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery', cls: 'pill-warning' },
  DELIVERED: { label: 'Delivered', cls: 'pill-brand' },
  CANCELLED: { label: 'Cancelled', cls: 'pill-danger' },
};

export const FREE_DELIVERY_THRESHOLD = 499;
export const DELIVERY_FEE = 40;
