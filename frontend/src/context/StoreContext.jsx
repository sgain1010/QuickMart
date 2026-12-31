import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD } from '../utils/format';

const StoreContext = createContext(null);

const GUEST_CART_KEY = 'quickmart_guest_cart';
const TOKEN_KEY = 'quickmart_token';

function computeLocalCartSummary(items) {
  const safeItems = Array.isArray(items) ? items : [];
  let subtotal = 0;
  let originalTotal = 0;
  let itemCount = 0;
  for (const item of safeItems) {
    subtotal += item.price * item.quantity;
    const orig = item.originalPrice > item.price ? item.originalPrice : item.price;
    originalTotal += orig * item.quantity;
    itemCount += item.quantity;
  }
  subtotal = Math.round(subtotal * 100) / 100;
  const productSavings = Math.round(Math.max(0, originalTotal - subtotal) * 100) / 100;
  const deliveryFee = subtotal === 0 ? 0 : subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  return {
    items: safeItems,
    itemCount,
    subtotal,
    productSavings,
    deliveryFee,
    total: Math.round((subtotal + deliveryFee) * 100) / 100,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
  };
}

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveGuestCart(items) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState(() => computeLocalCartSummary(readGuestCart()));
  const [wishlistIds, setWishlistIds] = useState([]);
  const [wishlistProducts, setWishlistProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [authModal, setAuthModal] = useState({ open: false, tab: 'login' });
  const [toasts, setToasts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      const data = await api.getCategories();
      setCategories(data || []);
    } catch {
      // handled in page view
    }
  }, []);

  const loadServerCartAndWishlist = useCallback(async () => {
    try {
      const [cartData, wlData] = await Promise.all([api.getCart(), api.getWishlist()]);
      setCart(cartData);
      setWishlistIds(wlData?.productIds || []);
      setWishlistProducts(wlData?.products || []);
    } catch {
      // ignore if token invalid
    }
  }, []);

  // Bootstrap session
  useEffect(() => {
    loadCategories();
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setAuthLoading(false);
      return;
    }
    api
      .me()
      .then((profile) => {
        setUser(profile);
        return loadServerCartAndWishlist();
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, [loadCategories, loadServerCartAndWishlist]);

  const handleAuthSuccess = useCallback(
    async (data) => {
      localStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
      setAuthModal({ open: false, tab: 'login' });

      // Merge any guest cart items into MongoDB
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        try {
          const merged = await api.syncCart(
            guestItems.map((i) => ({ productId: i.productId, quantity: i.quantity }))
          );
          setCart(merged);
          saveGuestCart([]);
        } catch {
          await loadServerCartAndWishlist();
        }
      } else {
        await loadServerCartAndWishlist();
      }
      try {
        const wl = await api.getWishlist();
        setWishlistIds(wl?.productIds || []);
        setWishlistProducts(wl?.products || []);
      } catch {
        // ignore
      }
      showToast(`Welcome back, ${data.user.name}!`, 'success');
    },
    [loadServerCartAndWishlist, showToast]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setWishlistIds([]);
    setWishlistProducts([]);
    setCart(computeLocalCartSummary([]));
    saveGuestCart([]);
    showToast('Signed out successfully');
  }, [showToast]);

  const openAuthModal = useCallback((tab = 'login') => {
    setAuthModal({ open: true, tab });
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModal((prev) => ({ ...prev, open: false }));
  }, []);

  const addToCart = useCallback(
    async (product, quantity = 1) => {
      if (!product || product.stock <= 0) {
        showToast('This product is out of stock', 'error');
        return;
      }
      if (user) {
        try {
          const updated = await api.addToCart(product.id, quantity);
          setCart(updated);
          showToast(`Added ${product.name} to cart`, 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      } else {
        const items = [...readGuestCart()];
        const idx = items.findIndex((i) => i.productId === product.id);
        if (idx >= 0) {
          items[idx] = {
            ...items[idx],
            quantity: Math.min(items[idx].quantity + quantity, product.stock),
          };
        } else {
          items.push({
            productId: product.id,
            name: product.name,
            imageUrl: product.imageUrl,
            category: product.category,
            unit: product.unit,
            price: product.price,
            originalPrice: product.originalPrice,
            quantity: Math.min(quantity, product.stock),
          });
        }
        saveGuestCart(items);
        setCart(computeLocalCartSummary(items));
        showToast(`Added ${product.name} to cart`, 'success');
      }
    },
    [user, showToast]
  );

  const updateCartQuantity = useCallback(
    async (productId, quantity) => {
      if (user) {
        try {
          const updated = await api.updateCartItem(productId, quantity);
          setCart(updated);
        } catch (err) {
          showToast(err.message, 'error');
        }
      } else {
        let items = [...readGuestCart()];
        if (quantity <= 0) {
          items = items.filter((i) => i.productId !== productId);
        } else {
          items = items.map((i) => (i.productId === productId ? { ...i, quantity } : i));
        }
        saveGuestCart(items);
        setCart(computeLocalCartSummary(items));
      }
    },
    [user, showToast]
  );

  const removeFromCart = useCallback(
    async (productId) => {
      if (user) {
        try {
          const updated = await api.removeCartItem(productId);
          setCart(updated);
        } catch (err) {
          showToast(err.message, 'error');
        }
      } else {
        const items = readGuestCart().filter((i) => i.productId !== productId);
        saveGuestCart(items);
        setCart(computeLocalCartSummary(items));
      }
    },
    [user, showToast]
  );

  const clearCart = useCallback(async () => {
    if (user) {
      try {
        const updated = await api.clearCart();
        setCart(updated);
      } catch {
        // ignore
      }
    } else {
      saveGuestCart([]);
      setCart(computeLocalCartSummary([]));
    }
  }, [user]);

  const toggleWishlist = useCallback(
    async (productId) => {
      if (!user) {
        openAuthModal('login');
        showToast('Sign in to save items to your wishlist', 'info');
        return;
      }
      try {
        const res = await api.toggleWishlist(productId);
        setWishlistIds(res.productIds || []);
        setWishlistProducts(res.products || []);
        showToast(res.added ? 'Saved to wishlist' : 'Removed from wishlist', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    },
    [user, openAuthModal, showToast]
  );

  const getItemQuantity = useCallback(
    (productId) => {
      const found = (cart?.items || []).find((i) => i.productId === productId);
      return found ? found.quantity : 0;
    },
    [cart]
  );

  const value = {
    user,
    setUser,
    authLoading,
    cart,
    setCart,
    wishlistIds,
    wishlistProducts,
    categories,
    loadCategories,
    cartDrawerOpen,
    setCartDrawerOpen,
    authModal,
    openAuthModal,
    closeAuthModal,
    handleAuthSuccess,
    logout,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    getItemQuantity,
    showToast,
    toasts,
    searchQuery,
    setSearchQuery,
    activeCategory,
    setActiveCategory,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
