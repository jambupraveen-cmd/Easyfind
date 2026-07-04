import React, { useState, useEffect, useRef } from 'react';
import { 
  Store, Heart, ShoppingBag, User as UserIcon, Search, 
  Sparkles, ShieldCheck, ArrowRight, CircleDot, ChevronRight, Check,
  LayoutGrid, History, Megaphone, Truck, RotateCcw, Headphones, 
  Send, Zap, ChevronDown, Mail
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Core parts
import DeviceFrame from './components/DeviceFrame';
import ProductCard from './components/ProductCard';
import ProductDetails from './components/ProductDetails';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import Profile from './components/Profile';
import CategoriesView from './components/CategoriesView';

import { PRODUCTS, CATEGORIES } from './data/products';
import { Product, CartItem, Address, SavedCard, Order, OrderStatus, Advertisement } from './types';
import { 
  subscribeToAuth, getWishlist, toggleWishlist, getUserProfile, 
  updateUserProfile, createOrder, getUserOrders, getAllProductReviews, isFirebaseAvailable,
  updateOrderStatus, broadcastPromotion, getCustomProducts, addCustomProduct,
  getCustomAdvertisements, addCustomAdvertisement
} from './lib/firebase';

const PROMO_SLIDES = [
  {
    id: 1,
    title: "VANGUARD ULTIMA",
    subtitle: "Acoustic Perfection",
    description: "Experience active noise cancellation and spatial sound reproduction in its purest form.",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80",
    color: "from-blue-600/30 to-slate-900/40",
    badge: "NEW RELEASE",
    code: "VANGUARD20",
    discount: "20% OFF"
  },
  {
    id: 2,
    title: "SYNAPSE WATCH",
    subtitle: "Next-Gen Biomarker Tracking",
    description: "Designed for premium endurance and surgical precision heart-rate monitoring.",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80",
    color: "from-teal-600/30 to-slate-900/40",
    badge: "TRENDING",
    code: "CHRONO15",
    discount: "15% OFF"
  },
  {
    id: 3,
    title: "AEGIS SHIELD PACK",
    subtitle: "Carbon Fiber Anti-Theft",
    description: "Waterproof, military-grade protection designed for modern digital nomads.",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80",
    color: "from-rose-600/30 to-slate-900/40",
    badge: "LIMITED STOCK",
    code: "NOMAD25",
    discount: "25% OFF"
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'store' | 'wishlist' | 'categories' | 'cart' | 'profile'>('store');
  const [isSearchBarVisible, setIsSearchBarVisible] = useState(true);
  const [isNavBarVisible, setIsNavBarVisible] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lastScrollPositions = useRef<WeakMap<HTMLElement, number>>(new WeakMap());
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userProfileData, setUserProfileData] = useState<any>(null);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [productsList, setProductsList] = useState<Product[]>(PRODUCTS);
  const [reviewsList, setReviewsList] = useState<any[]>([]);
  const [customAdvertisements, setCustomAdvertisements] = useState<Advertisement[]>([]);
  
  // Carousel Slide State
  const [currentSlide, setCurrentSlide] = useState(0);
  
  const allPromoSlides = [...PROMO_SLIDES, ...customAdvertisements];
  const activeSlide = allPromoSlides[currentSlide] || allPromoSlides[0];

  // Auto-play interval for slides
  useEffect(() => {
    if (allPromoSlides.length === 0) return;
    const slideInterval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % allPromoSlides.length);
    }, 6000);
    return () => clearInterval(slideInterval);
  }, [allPromoSlides.length]);
  
  // Cart & Wishlist state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  
  // Browsing filters
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('easyfind0_recent_searches');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isSearchFocusedDesktop, setIsSearchFocusedDesktop] = useState(false);
  const [isSearchFocusedMobile, setIsSearchFocusedMobile] = useState(false);

  const saveRecentSearch = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((q) => q.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 5); // Limit to 5 most recent
      try {
        localStorage.setItem('easyfind0_recent_searches', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const removeRecentSearch = (queryToRemove: string) => {
    setRecentSearches((prev) => {
      const updated = prev.filter((q) => q !== queryToRemove);
      try {
        localStorage.setItem('easyfind0_recent_searches', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const clearAllRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem('easyfind0_recent_searches');
    } catch (e) {
      console.error(e);
    }
  };

  const [selectedPriceRange, setSelectedPriceRange] = useState<string>('All');
  const [customMaxPrice, setCustomMaxPrice] = useState<number>(30000);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  
  // Overlay detailed views
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Recently Viewed state
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('easyfind0_recently_viewed');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const handleSelectProduct = (product: Product | null) => {
    setSelectedProduct(product);
    if (product) {
      setRecentlyViewed((prev) => {
        const filtered = prev.filter((id) => id !== product.id);
        const updated = [product.id, ...filtered].slice(0, 5);
        try {
          localStorage.setItem('easyfind0_recently_viewed', JSON.stringify(updated));
        } catch (e) {
          console.error(e);
        }
        return updated;
      });
    }
  };

  const [isCheckoutActive, setIsCheckoutActive] = useState(false);
  const [checkoutDiscount, setCheckoutDiscount] = useState(0);
  const [checkoutPromoCode, setCheckoutPromoCode] = useState('');
  const [pendingCheckout, setPendingCheckout] = useState(false);
  const [profileInitialOrder, setProfileInitialOrder] = useState<string | null>(null);

  // Professional Storefront states
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [liveNotification, setLiveNotification] = useState<{
    message: string;
    productName: string;
    location: string;
    time: string;
    image: string;
  } | null>(null);

  // Live Purchase Notification Simulation
  useEffect(() => {
    const locations = [
      'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 
      'Kolkata', 'Pune', 'Ahmedabad', 'Gurugram', 'Noida'
    ];
    const buyers = [
      'Rahul S.', 'Anjali K.', 'Priya M.', 'Aditya G.', 'Vikram R.', 
      'Sneha D.', 'Rohan P.', 'Aisha T.', 'Karan J.', 'Divya N.'
    ];
    const actions = [
      'just purchased', 'just added to bag', 'is viewing'
    ];

    const triggerNotification = () => {
      if (!productsList || productsList.length === 0) return;
      
      const randomProd = productsList[Math.floor(Math.random() * productsList.length)];
      const randomLoc = locations[Math.floor(Math.random() * locations.length)];
      const randomBuyer = buyers[Math.floor(Math.random() * buyers.length)];
      const randomAction = actions[Math.floor(Math.random() * actions.length)];
      
      setLiveNotification({
        message: `${randomBuyer} from ${randomLoc} ${randomAction}`,
        productName: randomProd.name,
        location: randomLoc,
        time: 'Just now',
        image: randomProd.images[0]
      });

      // Hide after 4.5 seconds
      setTimeout(() => {
        setLiveNotification(null);
      }, 4500);
    };

    // First trigger after 4 seconds
    const initialTimer = setTimeout(triggerNotification, 4000);

    // Then trigger every 20 seconds
    const interval = setInterval(() => {
      triggerNotification();
    }, 20000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [productsList]);
  
  
  // Unread status change order IDs for in-app notification badge
  const [unreadStatusChanges, setUnreadStatusChanges] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('luxecart_unread_changes');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Persist unread status changes to survive quick reloads
  useEffect(() => {
    try {
      localStorage.setItem('luxecart_unread_changes', JSON.stringify(unreadStatusChanges));
    } catch (e) {
      console.error(e);
    }
  }, [unreadStatusChanges]);

  // Clear notification badge when visiting the profile/account tab
  useEffect(() => {
    if (activeTab === 'profile' && unreadStatusChanges.length > 0) {
      setUnreadStatusChanges([]);
    }
  }, [activeTab, unreadStatusChanges]);

  // Dynamic order status progression simulator (Processing -> Shipped -> Delivered)
  useEffect(() => {
    if (!currentUser || userOrders.length === 0) return;

    const interval = setInterval(async () => {
      // Find orders that can be progressed
      const activeOrders = userOrders.filter(
        (o) => o.status === 'processing' || o.status === 'shipped'
      );
      if (activeOrders.length === 0) return;

      // Progress the oldest active order
      const targetOrder = activeOrders[activeOrders.length - 1];
      const nextStatus = targetOrder.status === 'processing' ? 'shipped' : 'delivered';

      try {
        await updateOrderStatus(targetOrder.id, nextStatus);

        // Add to unread status changes so the profile tab badge displays
        setUnreadStatusChanges((prev) => {
          if (!prev.includes(targetOrder.id)) {
            return [...prev, targetOrder.id];
          }
          return prev;
        });

        // Trigger dynamic system notifications
        showToast(`Order ${targetOrder.id} is now ${nextStatus.toUpperCase()}!`);

        // Refresh orders list seamlessly
        const updated = await getUserOrders(currentUser.uid);
        setUserOrders(updated);
      } catch (err) {
        console.error('Error in status progression simulator', err);
      }
    }, 15000); // Progresses an active order status every 15 seconds for a responsive demonstration

    return () => clearInterval(interval);
  }, [currentUser, userOrders]);

  // Toast alert
  const [toastMessage, setToastMessage] = useState('');

  const loadAndMergeRatings = async () => {
    try {
      const [allReviews, customProducts, customAds] = await Promise.all([
        getAllProductReviews(),
        getCustomProducts(),
        getCustomAdvertisements()
      ]);
      setReviewsList(allReviews);
      setCustomAdvertisements(customAds || []);

      const reviewsByProduct: { [key: string]: any[] } = {};
      allReviews.forEach((r: any) => {
        if (!reviewsByProduct[r.productId]) {
          reviewsByProduct[r.productId] = [];
        }
        reviewsByProduct[r.productId].push(r);
      });

      // Combine standard static products with custom products added by the user
      // Deduplicate by product ID to prevent React duplicate key errors
      const seenProductIds = new Set<string>();
      const combinedBaseProducts: Product[] = [];
      
      [...customProducts, ...PRODUCTS].forEach((p) => {
        if (p && p.id && !seenProductIds.has(p.id)) {
          seenProductIds.add(p.id);
          combinedBaseProducts.push(p);
        }
      });

      const updatedProducts = combinedBaseProducts.map((p) => {
        const prodReviews = reviewsByProduct[p.id] || [];
        if (prodReviews.length === 0) {
          return p;
        }
        const baseRating = p.rating || 4.5;
        const baseCount = p.reviewCount || 50;
        const newCount = baseCount + prodReviews.length;
        const totalSum = (baseRating * baseCount) + prodReviews.reduce((sum, r) => sum + r.rating, 0);
        const newRating = Number((totalSum / newCount).toFixed(1));
        return {
          ...p,
          rating: newRating,
          reviewCount: newCount
        };
      });

      setProductsList(updatedProducts);
    } catch (err) {
      console.error('Failed to merge reviews into products list', err);
    }
  };

  // Subscribe to Auth changes and load products reviews on mount
  useEffect(() => {
    loadAndMergeRatings();
    const unsubscribe = subscribeToAuth((user) => {
      setCurrentUser(user);
      if (user) {
        // Load wishlist
        getWishlist(user.uid).then((wl) => {
          setWishlist(wl);
        });
        // Load profile
        getUserProfile(user.uid).then((prof) => {
          if (prof) setUserProfileData(prof);
        });
        // Load orders
        getUserOrders(user.uid).then((orders) => {
          setUserOrders(orders);
        });
      } else {
        setWishlist([]);
        setUserProfileData(null);
        setUserOrders([]);
      }
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // Update cart badge/state in localstorage to survive quick reloads
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem('luxecart_cart_data');
      if (savedCart) {
        setCart(JSON.parse(savedCart));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Deep-linking effect for shared links
  useEffect(() => {
    if (productsList && productsList.length > 0) {
      const urlParams = new URLSearchParams(window.location.search);
      const prodId = urlParams.get('productId') || urlParams.get('product');
      if (prodId) {
        const found = productsList.find((p) => p.id === prodId);
        if (found) {
          handleSelectProduct(found);
          // Clean up URL parameters to keep the address bar clean
          const newUrl = window.location.pathname + window.location.hash;
          window.history.replaceState(null, '', newUrl);
        }
      }
    }
  }, [productsList]);

  // Handle redirect to secure checkout after successful user authentication
  useEffect(() => {
    if (currentUser && pendingCheckout) {
      setPendingCheckout(false);
      setIsCheckoutActive(true);
      showToast('Login successful! Proceeding to checkout...');
    }
  }, [currentUser, pendingCheckout]);

  // Reset visibility states when changing active tab to make navigating consistent
  useEffect(() => {
    setIsSearchBarVisible(true);
    setIsNavBarVisible(true);
  }, [activeTab]);

  // Dynamic Scroll Direction Handler for Sticky Top Search Bar & Bottom Nav Bar
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = (e: Event) => {
      const target = e.target as HTMLElement;
      // We only care about vertical scrollable elements inside the container
      if (!target || target.scrollHeight <= target.clientHeight) return;

      const scrollTop = target.scrollTop;
      const lastScrollTop = lastScrollPositions.current.get(target) || 0;
      const deltaY = scrollTop - lastScrollTop;

      // Update the last scroll position for this specific container
      lastScrollPositions.current.set(target, scrollTop);

      // Reset to fully visible when scrolled to the absolute top (with a small threshold)
      if (scrollTop <= 15) {
        setIsSearchBarVisible(true);
        setIsNavBarVisible(true);
        return;
      }

      // Ignore tiny scroll changes (e.g. bounce, jitter, small movements)
      if (Math.abs(deltaY) < 8) return;

      if (deltaY > 0) {
        // SWIPE UP / SCROLL DOWN -> Show Search Bar, Hide Nav Bar
        setIsSearchBarVisible(true);
        setIsNavBarVisible(false);
      } else {
        // SWIPE DOWN / SCROLL UP -> Hide Search Bar, Show Nav Bar
        setIsSearchBarVisible(false);
        setIsNavBarVisible(true);
      }
    };

    // Attach capturing scroll listener to intercept any nested scrollable container scrolling
    container.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    return () => {
      container.removeEventListener('scroll', handleScroll, { capture: true });
    };
  }, []);

  const saveCart = (newCart: CartItem[]) => {
    setCart(newCart);
    try {
      localStorage.setItem('luxecart_cart_data', JSON.stringify(newCart));
    } catch (e) {
      console.error(e);
    }
  };

  const [broadcastingPromoId, setBroadcastingPromoId] = useState<number | string | null>(null);

  const handleReleasePromotion = async (promo: any) => {
    setBroadcastingPromoId(promo.id);
    try {
      const sentCount = await broadcastPromotion(promo);
      showToast(`📢 Promotion broadcasted! Sent ${sentCount} simulated emails!`);
    } catch (err) {
      console.error('Failed to broadcast promotion newsletter', err);
      showToast('Error broadcasting promotion newsletter.');
    } finally {
      setBroadcastingPromoId(null);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2000);
  };

  // Cart Operations
  const handleAddToCart = (product: Product, size?: string, color?: string) => {
    const existingIdx = cart.findIndex(
      (item) => 
        item.product.id === product.id && 
        item.selectedSize === size && 
        item.selectedColor === color
    );

    let newCart = [...cart];
    if (existingIdx > -1) {
      newCart[existingIdx].quantity += 1;
    } else {
      newCart.push({
        id: 'cart_item_' + Math.random().toString(36).substring(2, 9),
        product,
        quantity: 1,
        selectedSize: size,
        selectedColor: color
      });
    }
    saveCart(newCart);
    showToast(`Added ${product.name} to bag`);
  };

  const handleBuyNow = (product: Product, size?: string, color?: string) => {
    const existingIdx = cart.findIndex(
      (item) => 
        item.product.id === product.id && 
        item.selectedSize === size && 
        item.selectedColor === color
    );

    let newCart = [...cart];
    if (existingIdx === -1) {
      newCart.push({
        id: 'cart_item_' + Math.random().toString(36).substring(2, 9),
        product,
        quantity: 1,
        selectedSize: size,
        selectedColor: color
      });
    }
    saveCart(newCart);

    if (!currentUser) {
      setPendingCheckout(true);
      handleSelectProduct(null);
      setActiveTab('profile');
      showToast('Please sign in to proceed to checkout');
      return;
    }

    handleSelectProduct(null);
    setCheckoutDiscount(0);
    setCheckoutPromoCode('');
    setIsCheckoutActive(true);
  };

  const handleUpdateCartQuantity = (id: string, delta: number) => {
    const updated = cart.map((item) => {
      if (item.id === id) {
        const nQ = item.quantity + delta;
        return { ...item, quantity: nQ > 0 ? nQ : 1 };
      }
      return item;
    }).filter((item) => item.quantity > 0);
    saveCart(updated);
  };

  const handleRemoveCartItem = (id: string) => {
    const updated = cart.filter((item) => item.id !== id);
    saveCart(updated);
    showToast('Removed item from bag');
  };

  const handleBuyAgain = (order: Order) => {
    let newCart = [...cart];
    order.items.forEach((item) => {
      const matchedProduct = productsList.find((p) => p.id === item.productId) || ({
        id: item.productId,
        name: item.name,
        price: item.price,
        images: [item.image],
        rating: 5,
        reviewCount: 0,
        description: '',
        category: '',
        specs: {},
        inStock: true
      } as Product);

      const existingIdx = newCart.findIndex(
        (c) => 
          c.product.id === item.productId && 
          c.selectedSize === item.selectedSize && 
          c.selectedColor === item.selectedColor
      );

      if (existingIdx > -1) {
        newCart[existingIdx].quantity += item.quantity;
      } else {
        newCart.push({
          id: 'cart_item_' + Math.random().toString(36).substring(2, 9),
          product: matchedProduct,
          quantity: item.quantity,
          selectedSize: item.selectedSize,
          selectedColor: item.selectedColor
        });
      }
    });

    saveCart(newCart);
    setActiveTab('cart');
    showToast(`Order items repopulated in your bag!`);
  };

  // Wishlist operations
  const handleToggleWishlist = async (productId: string) => {
    if (!currentUser) {
      setActiveTab('profile');
      showToast('Please sign in to save items');
      return;
    }
    try {
      const updated = await toggleWishlist(currentUser.uid, productId);
      setWishlist(updated);
      showToast(updated.includes(productId) ? 'Added to wishlist' : 'Removed from wishlist');
    } catch (e) {
      console.error('Failed to toggle wishlist', e);
    }
  };

  // Profile saves for addresses / cards
  const handleSaveProfileAddress = async (addr: Address) => {
    if (!currentUser) return;
    const currentAddresses = userProfileData?.addresses || [];
    const updated = [...currentAddresses, addr];
    try {
      await updateUserProfile(currentUser.uid, { addresses: updated });
      setUserProfileData({ ...userProfileData, addresses: updated });
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveProfileCard = async (card: SavedCard) => {
    if (!currentUser) return;
    const currentCards = userProfileData?.cards || [];
    const updated = [...currentCards, card];
    try {
      await updateUserProfile(currentUser.uid, { cards: updated });
      setUserProfileData({ ...userProfileData, cards: updated });
    } catch (e) {
      console.error(e);
    }
  };

  // Proceed to Checkout Trigger
  const handleProceedToCheckout = (discountPct: number, promoCode: string) => {
    if (!currentUser) {
      setPendingCheckout(true);
      setCheckoutDiscount(discountPct);
      setCheckoutPromoCode(promoCode);
      setActiveTab('profile');
      showToast('Please sign in to proceed to checkout');
      return;
    }
    setCheckoutDiscount(discountPct);
    setCheckoutPromoCode(promoCode);
    setIsCheckoutActive(true);
  };

  // Place actual order
  const handlePlaceOrder = async (address: Address, card: SavedCard) => {
    if (!currentUser) throw new Error('Not authenticated');

    const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const discountAmount = Math.round((subtotal * checkoutDiscount) / 100);
    const shippingFee = subtotal > 150 ? 0 : 15;
    const estimatedTax = Math.round((subtotal - discountAmount) * 0.08);
    const total = subtotal - discountAmount + shippingFee + estimatedTax;

    const orderData: Omit<Order, 'id' | 'createdAt'> = {
      userId: currentUser.uid,
      items: cart.map((c) => ({
        productId: c.product.id,
        name: c.product.name,
        price: c.product.price,
        quantity: c.quantity,
        image: c.product.images[0],
        selectedSize: c.selectedSize,
        selectedColor: c.selectedColor
      })),
      subtotal,
      shipping: shippingFee,
      tax: estimatedTax,
      discount: discountAmount,
      total,
      status: 'processing', // Instant start at processing
      shippingAddress: address,
      paymentMethod: {
        brand: card.brand,
        last4: card.number.substring(card.number.length - 4)
      },
      estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days out
      trackingHistory: [
        {
          status: 'processing',
          timestamp: new Date().toISOString(),
          title: 'Order Processing',
          description: 'Merchant accepted allocation and is packaging item bundles.'
        },
        {
          status: 'pending',
          timestamp: new Date().toISOString(),
          title: 'Transaction Authorized',
          description: 'Deposit capture cleared standard gateway audits.'
        }
      ]
    };

    const orderId = await createOrder(orderData);
    
    // Success: Clean cart
    saveCart([]);
    
    // Reload user profile data and orders
    setTimeout(() => {
      getUserProfile(currentUser.uid).then((p) => {
        if (p) setUserProfileData(p);
      });
      getUserOrders(currentUser.uid).then((orders) => {
        setUserOrders(orders);
      });
    }, 500);

    return orderId;
  };

  // Filter products based on search, category, and price range
  const filteredProducts = productsList.filter((p) => {
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    let matchesPrice = true;
    if (selectedPriceRange === 'under-5000') {
      matchesPrice = p.price < 5000;
    } else if (selectedPriceRange === '5000-10000') {
      matchesPrice = p.price >= 5000 && p.price <= 10000;
    } else if (selectedPriceRange === '10000-20000') {
      matchesPrice = p.price >= 10000 && p.price <= 20000;
    } else if (selectedPriceRange === '20000-plus') {
      matchesPrice = p.price > 20000;
    }

    const matchesSlider = p.price <= customMaxPrice;

    return matchesCategory && matchesSearch && matchesPrice && matchesSlider;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-asc') {
      return a.price - b.price;
    }
    if (sortBy === 'price-desc') {
      return b.price - a.price;
    }
    return 0; // maintain default featured/chronological order
  });

  const cartBadgeCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <DeviceFrame>
      <div className="flex-1 flex flex-col h-full bg-slate-950 relative overflow-hidden">
        
        {/* GLOBAL TOAST BANNER */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-4 left-4 right-4 z-50 bg-slate-900 border border-teal-500/35 text-teal-300 font-bold text-[11px] px-4 py-2.5 rounded-xl flex items-center gap-2 justify-center shadow-lg"
            >
              <Check className="w-3.5 h-3.5" /> {toastMessage}
            </motion.div>
          )}

          {liveNotification && (
            <motion.div
              initial={{ opacity: 0, x: -20, y: 30 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="absolute bottom-20 left-4 right-4 z-40 bg-slate-950/95 border border-slate-900 shadow-2xl p-3 rounded-2xl flex items-center gap-3 select-none pointer-events-none backdrop-blur-md"
            >
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-slate-900">
                <img src={liveNotification.image} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[9px] font-black uppercase text-teal-400 font-mono tracking-wider flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse inline-block" /> Live activity
                  </span>
                  <span className="text-[8px] text-slate-500 font-mono">1s ago</span>
                </div>
                <p className="text-[10px] text-slate-350 font-bold leading-tight mt-0.5">{liveNotification.message}</p>
                <p className="text-[9px] text-slate-500 font-medium truncate mt-0.5">{liveNotification.productName}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SECURE CHECKOUT OVERLAY (TAKES ENTIRE SCREEN OF MOBILE SHELL FOR CONTEXT ISOLATION) */}
        {isCheckoutActive ? (
          <Checkout
            cartItems={cart}
            subtotal={cart.reduce((s, it) => s + it.product.price * it.quantity, 0)}
            discountPct={checkoutDiscount}
            promoCode={checkoutPromoCode}
            userProfile={userProfileData}
            onSaveAddress={handleSaveProfileAddress}
            onSaveCard={handleSaveProfileCard}
            onPlaceOrder={handlePlaceOrder}
            onCancel={(viewOrderId) => {
              setIsCheckoutActive(false);
              // Auto land on profile screen after successful or cancelled order
              setActiveTab('profile');
              if (viewOrderId) {
                setProfileInitialOrder(viewOrderId);
              }
            }}
          />
        ) : selectedProduct ? (
          /* DETAILED VIEW OVERLAY */
          <ProductDetails
            product={productsList.find((p) => p.id === selectedProduct.id) || selectedProduct}
            onBack={() => handleSelectProduct(null)}
            isWishlisted={wishlist.includes(selectedProduct.id)}
            onToggleWishlist={() => handleToggleWishlist(selectedProduct.id)}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            currentUser={currentUser}
            hasPurchased={userOrders.some((order) => order.items.some((it) => it.productId === selectedProduct.id))}
            onReviewSubmitted={loadAndMergeRatings}
            allProducts={productsList}
          />
        ) : (
          /* STANDARD TAB NAVIGATION CONTAINER */
          <div 
            ref={scrollContainerRef}
            className="flex-1 flex flex-col h-full overflow-hidden relative"
          >
            
            {/* DESKTOP-ONLY TOP HEADER NAVIGATION BAR */}
            <header className="hidden md:flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-900/80 shrink-0 select-none">
              <div className="flex items-center gap-8">
                {/* Brand Logo */}
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab('store')}>
                  <Sparkles className="w-5 h-5 text-teal-400 animate-pulse" />
                  <h1 className="text-lg font-black tracking-widest text-white uppercase font-sans">EasyFind0</h1>
                </div>

                {/* Search Bar integrated */}
                <div className="relative w-72" id="desktop-search-container">
                  <input
                    type="text"
                    placeholder="Search premium smart gear..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        saveRecentSearch(searchQuery);
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    onFocus={() => setIsSearchFocusedDesktop(true)}
                    onBlur={() => {
                      // Slight delay so list onMouseDown can fire before container blurs and unmounts
                      setTimeout(() => setIsSearchFocusedDesktop(false), 200);
                    }}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-3.5 pr-9 text-xs text-slate-950 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all font-sans shadow-sm"
                  />
                  <Search 
                    onClick={() => saveRecentSearch(searchQuery)}
                    className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 hover:text-teal-600 cursor-pointer transition-all" 
                  />

                  {/* Recent Searches Dropdown overlay */}
                  {isSearchFocusedDesktop && recentSearches.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1.5 bg-slate-950 border border-slate-800/80 rounded-xl shadow-2xl p-2.5 z-50 overflow-hidden">
                      <div className="flex items-center justify-between border-b border-slate-900 pb-2 mb-2">
                        <span className="text-[9px] font-black uppercase text-slate-500 font-sans tracking-widest flex items-center gap-1">
                          <History className="w-3 h-3 text-teal-400" /> Recent Searches
                        </span>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            clearAllRecentSearches();
                          }}
                          className="text-[9px] font-bold text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          Clear All
                        </button>
                      </div>
                      <div className="space-y-0.5 max-h-48 overflow-y-auto">
                        {recentSearches.map((term, idx) => (
                          <div
                            key={idx}
                            onMouseDown={() => {
                              setSearchQuery(term);
                              saveRecentSearch(term);
                            }}
                            className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-900/60 cursor-pointer group/item"
                          >
                            <span className="text-[11px] text-slate-300 group-hover/item:text-teal-400 transition-colors font-sans truncate pr-2">
                              {term}
                            </span>
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                removeRecentSearch(term);
                              }}
                              className="text-slate-500 hover:text-rose-400 p-0.5 rounded cursor-pointer opacity-0 group-hover/item:opacity-100 transition-opacity"
                            >
                              <span className="text-[10px] font-bold">×</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Navigation Tabs (Horizontal) */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('store')}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                    activeTab === 'store' ? 'bg-teal-500 text-slate-950 font-black shadow-lg shadow-teal-500/10' : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" /> Store
                </button>

                <button
                  onClick={() => setActiveTab('categories')}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                    activeTab === 'categories' ? 'bg-teal-500 text-slate-950 font-black shadow-lg shadow-teal-500/10' : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Sectors
                </button>

                <button
                  onClick={() => setActiveTab('wishlist')}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 relative ${
                    activeTab === 'wishlist' ? 'bg-teal-500 text-slate-950 font-black shadow-lg shadow-teal-500/10' : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" /> Favorites
                </button>

                <button
                  onClick={() => setActiveTab('cart')}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 relative ${
                    activeTab === 'cart' ? 'bg-teal-500 text-slate-950 font-black shadow-lg shadow-teal-500/10' : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Cart
                  {cartBadgeCount > 0 && (
                    <span className="bg-rose-500 text-white font-black text-[8px] px-1.5 py-0.5 rounded-full font-mono animate-pulse">
                      {cartBadgeCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('profile')}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 relative ${
                    activeTab === 'profile' ? 'bg-teal-500 text-slate-950 font-black shadow-lg shadow-teal-500/10' : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <UserIcon className="w-3.5 h-3.5" /> Account
                  {unreadStatusChanges.length > 0 && (
                    <span className="bg-rose-500 text-white font-black text-[8px] px-1.5 py-0.5 rounded-full font-mono animate-pulse">
                      {unreadStatusChanges.length}
                    </span>
                  )}
                </button>
              </div>
            </header>

            {/* TAB CONTENT: 1. STORE FRONT */}
            {activeTab === 'store' && (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Store Branding & Header (Mobile Only) */}
                <motion.div 
                  animate={{ 
                    y: isSearchBarVisible ? 0 : -80,
                    height: isSearchBarVisible ? 'auto' : 0, 
                    opacity: isSearchBarVisible ? 1 : 0,
                    paddingTop: isSearchBarVisible ? 16 : 0,
                    paddingBottom: isSearchBarVisible ? 16 : 0,
                    borderBottomWidth: isSearchBarVisible ? 1 : 0
                  }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  className="md:hidden px-4 bg-gradient-to-b from-slate-900 to-slate-950 border-slate-900/60 shrink-0 space-y-3.5 overflow-hidden"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-5 h-5 text-teal-400" />
                      <h1 className="text-base font-black tracking-wider text-white">EasyFind0</h1>
                    </div>
                    <span className="text-[9px] font-bold font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> SECURED
                    </span>
                  </div>

                  {/* Search bar */}
                  <div className="relative" id="mobile-search-container">
                    <input
                      type="text"
                      placeholder="Search premium smart gear..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          saveRecentSearch(searchQuery);
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                      onFocus={() => setIsSearchFocusedMobile(true)}
                      onBlur={() => {
                        // Slight delay so list items' onMouseDown can fire before container blurs and unmounts
                        setTimeout(() => setIsSearchFocusedMobile(false), 200);
                      }}
                      className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-3 pr-10 text-xs text-slate-950 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 font-sans shadow-sm"
                    />
                    <Search 
                      onClick={() => saveRecentSearch(searchQuery)}
                      className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 hover:text-teal-600 cursor-pointer transition-all" 
                    />

                    {/* Recent Searches Dropdown overlay */}
                    {isSearchFocusedMobile && recentSearches.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1.5 bg-slate-950 border border-slate-800/80 rounded-xl shadow-2xl p-3 z-50 overflow-hidden">
                        <div className="flex items-center justify-between border-b border-slate-900 pb-2 mb-2">
                          <span className="text-[9px] font-black uppercase text-slate-500 font-sans tracking-widest flex items-center gap-1">
                            <History className="w-3 h-3 text-teal-400" /> Recent Searches
                          </span>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              clearAllRecentSearches();
                            }}
                            className="text-[9px] font-bold text-slate-400 hover:text-rose-400 cursor-pointer"
                          >
                            Clear All
                          </button>
                        </div>
                        <div className="space-y-0.5 max-h-48 overflow-y-auto">
                          {recentSearches.map((term, idx) => (
                            <div
                              key={idx}
                              onMouseDown={() => {
                                setSearchQuery(term);
                                saveRecentSearch(term);
                              }}
                              className="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-slate-900/60 cursor-pointer group/item"
                            >
                              <span className="text-[11px] text-slate-300 group-hover/item:text-teal-400 transition-colors font-sans truncate pr-2">
                                {term}
                              </span>
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  removeRecentSearch(term);
                                }}
                                className="text-slate-400 hover:text-rose-400 p-1 rounded cursor-pointer opacity-100 transition-opacity"
                              >
                                <span className="text-sm font-bold">×</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* Categories slider */}
                <div className="px-4 py-2.5 border-b border-slate-900 overflow-x-auto scrollbar-none flex gap-1.5 shrink-0 bg-slate-950">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                        selectedCategory === cat
                          ? 'bg-teal-500 text-slate-950 shadow-sm'
                          : 'text-slate-400 bg-slate-900/40 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Elegant Price & Budget Filters */}
                <div className="px-4 py-3 bg-slate-950 border-b border-slate-900 flex flex-col gap-2.5 shrink-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest font-sans">
                      Filter & Sort
                    </span>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-black uppercase text-slate-500 font-sans tracking-wide">Sort:</span>
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as any)}
                          className="bg-slate-900 border border-slate-800 text-[10px] font-bold text-teal-400 rounded-lg py-1 px-2 focus:outline-none focus:border-teal-500 transition-all font-sans cursor-pointer"
                        >
                          <option value="featured" className="bg-slate-950 text-slate-300">Featured</option>
                          <option value="price-asc" className="bg-slate-950 text-slate-300">Price: Low to High</option>
                          <option value="price-desc" className="bg-slate-950 text-slate-300">Price: High to Low</option>
                        </select>
                      </div>
                      {(selectedPriceRange !== 'All' || customMaxPrice !== 30000 || sortBy !== 'featured') && (
                        <button
                          onClick={() => {
                            setSelectedPriceRange('All');
                            setCustomMaxPrice(30000);
                            setSortBy('featured');
                          }}
                          className="text-[10px] text-teal-400 font-bold hover:underline transition-all"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    {/* Presets Grid/Row */}
                    <div className="flex overflow-x-auto gap-1.5 scrollbar-none [&::-webkit-scrollbar]:hidden pb-1 -mx-4 px-4 touch-pan-x select-none">
                      {[
                        { label: 'All', value: 'All' },
                        { label: 'Under ₹5,000', value: 'under-5000' },
                        { label: '₹5,000 - ₹10,000', value: '5000-10000' },
                        { label: '₹10,000 - ₹20,000', value: '10000-20000' },
                        { label: '₹20,000+', value: '20000-plus' }
                      ].map((preset) => (
                        <button
                          key={preset.value}
                          onClick={() => {
                            setSelectedPriceRange(preset.value);
                            // Set custom slider maximum appropriately to avoid conflicts
                            if (preset.value === 'under-5000') setCustomMaxPrice(5000);
                            else if (preset.value === '5000-10000') setCustomMaxPrice(10000);
                            else if (preset.value === '10000-20000') setCustomMaxPrice(20000);
                            else setCustomMaxPrice(30000);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all border shrink-0 whitespace-nowrap ${
                            selectedPriceRange === preset.value
                              ? 'bg-teal-500/10 text-teal-400 border-teal-500/35 shadow-sm'
                              : 'text-slate-400 bg-slate-900/40 border-slate-800/80 hover:text-slate-200'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    {/* Interactive Slider */}
                    <div className="flex items-center gap-3 bg-slate-900/30 border border-slate-900/80 px-3.5 py-2 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-mono font-medium whitespace-nowrap">
                        Max Budget: <span className="text-teal-400 font-bold font-mono">₹{customMaxPrice.toLocaleString('en-IN')}</span>
                      </span>
                      <input
                        type="range"
                        min="3000"
                        max="30000"
                        step="500"
                        value={customMaxPrice}
                        onChange={(e) => {
                          setCustomMaxPrice(Number(e.target.value));
                          setSelectedPriceRange('All'); // Override custom preset to let slider act as master filter
                        }}
                        className="flex-1 accent-teal-400 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Products Grid */}
                <div className="flex-1 overflow-y-auto p-4 pb-20 scrollbar-none">
                  
                  {/* BRAND HERO SLIDE CAROUSEL */}
                  <div className="mb-6 relative h-48 md:h-64 rounded-2xl overflow-hidden border border-slate-900 bg-slate-950 shadow-xl group/hero">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentSlide}
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        transition={{ duration: 0.5 }}
                        className={`absolute inset-0 bg-gradient-to-r ${activeSlide.color || 'from-teal-600/30 to-slate-900/40'} flex flex-col justify-between p-5 md:p-8`}
                      >
                        {/* Background Decorative Image / Product Image Preview */}
                        <div className="absolute right-0 bottom-0 top-0 w-1/2 md:w-2/5 overflow-hidden rounded-l-3xl">
                          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-transparent to-transparent z-10" />
                          <img
                            src={activeSlide.image}
                            alt={activeSlide.title}
                            className="w-full h-full object-cover opacity-80 group-hover/hero:scale-105 transition-transform duration-700"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        {/* Content Area */}
                        <div className="relative z-20 max-w-[60%] flex flex-col h-full justify-between items-start">
                          <span className="text-[9px] font-black uppercase tracking-widest bg-teal-500/20 text-teal-400 px-2.5 py-1 rounded-full border border-teal-500/30">
                            {activeSlide.badge}
                          </span>

                          <div className="my-2">
                            <h2 className="text-xs font-black text-teal-400 font-mono tracking-widest uppercase">{activeSlide.subtitle}</h2>
                            <h1 className="text-lg md:text-2xl font-black tracking-tight text-white mt-1 uppercase">
                              {activeSlide.title}
                            </h1>
                            <p className="text-[10px] md:text-xs text-slate-400 mt-1.5 font-medium leading-relaxed max-w-sm line-clamp-2 md:line-clamp-none">
                              {activeSlide.description}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            {/* Copy Coupon Action Button */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                navigator.clipboard.writeText(activeSlide.code || 'WELCOME10');
                                showToast(`Copied coupon code ${activeSlide.code || 'WELCOME10'}! Applied at checkout.`);
                              }}
                              className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all border border-white/10"
                            >
                              Code: <span className="text-teal-400 font-mono">{activeSlide.code || 'WELCOME10'}</span>
                            </button>

                            {/* Simulate Newsletter Broadcast Trigger */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleReleasePromotion(activeSlide);
                              }}
                              disabled={broadcastingPromoId === activeSlide.id}
                              className="px-3.5 py-1.5 bg-teal-500 hover:bg-teal-600 disabled:bg-slate-800 text-slate-950 disabled:text-slate-500 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center gap-1 transition-all"
                              title="Broadcast this promotion to all subscribed customers"
                            >
                              {broadcastingPromoId === activeSlide.id ? (
                                <span className="w-3 h-3 border border-slate-950 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <Megaphone className="w-3 h-3" />
                              )}
                              <span>Release Promo</span>
                            </button>
                            
                            {activeSlide.discount && (
                              <span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2.5 py-1 rounded-lg">
                                {activeSlide.discount}
                              </span>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>

                    {/* Navigation Dots */}
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-30">
                      {allPromoSlides.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setCurrentSlide(idx)}
                          className={`w-1.5 h-1.5 rounded-full transition-all ${
                            currentSlide === idx ? 'bg-teal-400 w-4' : 'bg-slate-700 hover:bg-slate-500'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* RECENTLY VIEWED ROW */}
                  {recentlyViewed.length > 0 && (
                    <div className="mb-6 shrink-0 select-none">
                      <div className="flex items-center gap-2 mb-3">
                        <History className="w-3.5 h-3.5 text-teal-400" />
                        <h3 className="text-[10px] font-black text-slate-450 uppercase tracking-wider font-mono">Recently Viewed</h3>
                      </div>
                      <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none snap-x snap-mandatory">
                        {recentlyViewed
                          .map((id) => productsList.find((p) => p.id === id))
                          .filter((p): p is Product => p !== undefined)
                          .map((p) => (
                            <div
                              key={p.id}
                              onClick={() => handleSelectProduct(p)}
                              className="w-[110px] md:w-[130px] flex-shrink-0 bg-slate-900/40 hover:bg-slate-900/90 border border-slate-900/80 hover:border-teal-500/30 rounded-2xl overflow-hidden cursor-pointer transition-all hover:scale-[1.02] snap-start relative group p-2 flex flex-col gap-1.5"
                            >
                              <div className="aspect-square w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-900/60 relative">
                                <img
                                  src={p.images[0]}
                                  alt={p.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-[10px] font-bold text-slate-300 line-clamp-1 group-hover:text-teal-400 transition-colors">
                                  {p.name}
                                </span>
                                <span className="text-[10px] font-black text-teal-400 font-mono mt-0.5">
                                  ₹{p.price.toLocaleString('en-IN')}
                                </span>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {sortedProducts.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
                      {sortedProducts.map((prod) => (
                        <ProductCard
                          key={prod.id}
                          product={prod}
                          onSelect={handleSelectProduct}
                          isWishlisted={wishlist.includes(prod.id)}
                          onToggleWishlist={() => handleToggleWishlist(prod.id)}
                          onAddToCart={handleAddToCart}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-500 text-xs space-y-1">
                      <p className="font-semibold text-slate-400">No premium items match your filter.</p>
                      <p className="text-[10px]">Try broad words like "headphones" or "leather".</p>
                    </div>
                  )}

                  {/* TRUST BADGES SECTION */}
                  <div className="mt-12 pt-8 border-t border-slate-900 grid grid-cols-2 gap-4">
                    {[
                      { icon: ShieldCheck, title: "Secure Payments", desc: "100% encrypted checkout" },
                      { icon: Truck, title: "Express Shipping", desc: "Free delivery over ₹999" },
                      { icon: RotateCcw, title: "Easy 14-Day Returns", desc: "Hassle-free dynamic refunds" },
                      { icon: Headphones, title: "Premium 24/7 Support", desc: "Dedicated concierge care" },
                    ].map((badge, idx) => (
                      <div key={idx} className="flex gap-2.5 p-3.5 rounded-2xl bg-slate-900/40 border border-slate-900 hover:border-teal-500/20 transition-all group">
                        <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-400 group-hover:scale-110 transition-transform">
                          <badge.icon className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black tracking-wide text-slate-200 uppercase">{badge.title}</span>
                          <span className="text-[9px] text-slate-500 mt-0.5 leading-normal">{badge.desc}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* BENTO STATS SECTION */}
                  <div className="mt-8 grid grid-cols-3 gap-3 bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-900 p-4 rounded-3xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/5 rounded-full blur-2xl pointer-events-none" />
                    {[
                      { value: "4.9★", label: "Average Rating", desc: "From 12,000+ verified shoppers" },
                      { value: "24-Hr", label: "Express Dispatch", desc: "Surgically packed and sent" },
                      { value: "100%", label: "Genuine Certified", desc: "Direct manufacturer sourcing" },
                    ].map((stat, idx) => (
                      <div key={idx} className="flex flex-col items-center text-center">
                        <span className="text-sm font-black text-teal-400 font-mono tracking-tight">{stat.value}</span>
                        <span className="text-[9px] font-black text-slate-300 uppercase tracking-wide mt-1">{stat.label}</span>
                        <span className="text-[8px] text-slate-500 mt-0.5 leading-tight">{stat.desc}</span>
                      </div>
                    ))}
                  </div>

                  {/* FAQ ACCORDION SECTION */}
                  <div className="mt-8 space-y-3">
                    <div className="flex items-center gap-2 mb-1 px-1">
                      <CircleDot className="w-3.5 h-3.5 text-teal-400" />
                      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider font-mono">Frequently Asked Questions</h3>
                    </div>
                    {[
                      {
                        q: "Are all products authentic and covered by warranty?",
                        a: "Absolutely. EasyFind0 is an authorized premium retailer. Every smart device, lifestyle accessory, and apparel piece is 100% genuine and carries full original manufacturer warranty plus our secure 1-year product shield."
                      },
                      {
                        q: "How long does shipping take and can I track my order?",
                        a: "Our express shipping typically delivers within 2-4 business days across India. Once dispatched, a live tracking link is immediately sent to your profile orders screen for instant parcel monitoring."
                      },
                      {
                        q: "What is your return and refund policy?",
                        a: "We offer a flexible 14-day return window. If you are not absolutely satisfied, initiate a return from your profile section, and our courier partners will schedule a free home pick-up. Refunds are credited instantly."
                      }
                    ].map((faq, idx) => {
                      const isOpen = openFaq === idx;
                      return (
                        <div 
                          key={idx} 
                          className="border border-slate-900 rounded-2xl overflow-hidden bg-slate-900/20 transition-all hover:border-slate-800"
                        >
                          <button
                            onClick={() => setOpenFaq(isOpen ? null : idx)}
                            className="w-full flex items-center justify-between p-4 text-left transition-colors cursor-pointer focus:outline-none"
                          >
                            <span className="text-[11px] font-bold text-slate-200 pr-4 leading-normal">{faq.q}</span>
                            <ChevronDown className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-teal-400' : ''}`} />
                          </button>
                          <motion.div
                            initial={false}
                            animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
                            transition={{ duration: 0.3, ease: 'easeInOut' }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-4 text-[10px] text-slate-450 leading-relaxed border-t border-slate-900/60 pt-2.5">
                              {faq.a}
                            </div>
                          </motion.div>
                        </div>
                      );
                    })}
                  </div>

                  {/* STOREFOOTER & NEWSLETTER SECTION */}
                  <div className="mt-12 pt-8 border-t border-slate-900 pb-8 flex flex-col gap-6">
                    <div className="bg-gradient-to-r from-slate-950 to-slate-900 border border-slate-900 rounded-3xl p-5 relative overflow-hidden flex flex-col gap-4">
                      <div className="absolute -bottom-10 -right-10 w-28 h-28 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-teal-400" />
                        <span className="text-[10px] font-black text-teal-400 tracking-widest font-mono uppercase">EasyFind0 Insider</span>
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-white uppercase tracking-tight">Unlock 15% Off Your Next Discovery</h4>
                        <p className="text-[9px] text-slate-550 mt-1 leading-normal max-w-xs">
                          Subscribe for bespoke drops, direct member rewards, and find alerts.
                        </p>
                      </div>
                      
                      {newsletterSubscribed ? (
                        <div className="bg-teal-500/10 border border-teal-500/30 text-teal-400 p-3.5 rounded-2xl flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-wider animate-pulse">
                          <Check className="w-4 h-4" /> Successfully Subscribed! Check your inbox.
                        </div>
                      ) : (
                        <form 
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (newsletterEmail.trim()) {
                              setNewsletterSubscribed(true);
                              showToast("📨 Subscribed to EasyFind0 newsletter!");
                            }
                          }}
                          className="flex gap-2"
                        >
                          <input
                            type="email"
                            required
                            placeholder="Enter your concierge email"
                            value={newsletterEmail}
                            onChange={(e) => setNewsletterEmail(e.target.value)}
                            className="flex-1 bg-slate-950 border border-slate-800 focus:border-teal-500 text-[10px] font-medium text-white placeholder-slate-600 rounded-2xl px-3.5 focus:outline-none transition-colors"
                          />
                          <button 
                            type="submit"
                            className="bg-teal-500 hover:bg-teal-600 text-slate-950 px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer active:scale-95 shrink-0 font-sans"
                          >
                            <span>Subscribe</span>
                            <Send className="w-3 h-3" />
                          </button>
                        </form>
                      )}
                    </div>

                    {/* Brand Meta Footer */}
                    <div className="flex flex-col items-center text-center gap-3 pt-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] font-black tracking-widest text-white uppercase font-sans">
                          EASY<span className="text-teal-400 font-mono">FIND0</span>
                        </span>
                        <span className="text-[7px] font-extrabold text-slate-600 bg-slate-950 px-2 py-0.5 rounded border border-slate-900 font-mono uppercase">VERIFIED</span>
                      </div>
                      <p className="text-[9px] text-slate-600 leading-normal max-w-xs font-medium">
                        © 2026 EasyFind0. Built with premium specifications, carbon fiber materials, and absolute precision. All Rights Reserved.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: 2. WISHLIST */}
            {activeTab === 'wishlist' && (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="sticky top-0 z-20 px-4 py-3 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-teal-400" />
                  <h2 className="text-sm font-bold text-white">My Wishlist</h2>
                </div>

                <div className="flex-1 overflow-y-auto p-4 pb-20">
                  {wishlist.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
                      {productsList.filter((p) => wishlist.includes(p.id)).map((prod) => (
                        <ProductCard
                          key={prod.id}
                          product={prod}
                          onSelect={handleSelectProduct}
                          isWishlisted={true}
                          onToggleWishlist={() => handleToggleWishlist(prod.id)}
                          onAddToCart={handleAddToCart}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-8 text-center h-full my-auto">
                      <div className="w-14 h-14 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 mb-3">
                        <Heart className="w-6 h-6 animate-pulse" />
                      </div>
                      <h3 className="text-sm font-bold text-white mb-0.5">Your Wishlist is Empty</h3>
                      <p className="text-[11px] text-slate-400 max-w-xs leading-normal">
                        Browse premium smart gear and tap the heart icon to save products you love.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: 2.5. CATEGORIES OVERVIEW */}
            {activeTab === 'categories' && (
              <CategoriesView
                products={productsList}
                onSelectCategory={(category) => {
                  setSelectedCategory(category);
                  setActiveTab('store');
                }}
                onSelectProduct={handleSelectProduct}
              />
            )}

            {/* TAB CONTENT: 3. SHOPPING BAG */}
            {activeTab === 'cart' && (
              <Cart
                items={cart}
                onUpdateQuantity={handleUpdateCartQuantity}
                onRemoveItem={handleRemoveCartItem}
                onProceedToCheckout={handleProceedToCheckout}
              />
            )}

            {/* TAB CONTENT: 4. USER PROFILE AND ORDERS */}
            {activeTab === 'profile' && (
              <Profile
                currentUser={currentUser}
                onAuthChange={setCurrentUser}
                onReviewProduct={(productId) => {
                  const p = productsList.find((item) => item.id === productId);
                  if (p) handleSelectProduct(p);
                }}
                initialOrderId={profileInitialOrder}
                onClearInitialOrder={() => setProfileInitialOrder(null)}
                onBuyAgain={handleBuyAgain}
                profileData={userProfileData}
                orders={userOrders}
                onUpdateProfile={setUserProfileData}
                onUpdateOrders={setUserOrders}
                onRefreshProducts={loadAndMergeRatings}
              />
            )}

            {/* BOTTOM STADIUM-STYLE FLOATING PILL NAV BAR */}
            <motion.div 
              animate={{ 
                y: isNavBarVisible ? 0 : 100, 
                opacity: isNavBarVisible ? 1 : 0,
                pointerEvents: isNavBarVisible ? 'auto' : 'none'
              }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute bottom-4 left-4 right-4 h-15 bg-white border border-slate-200/90 rounded-full grid grid-cols-5 items-center px-1 z-30 select-none shadow-xl shadow-slate-300/40"
            >
              <button
                onClick={() => setActiveTab('store')}
                className={`flex flex-col items-center justify-center gap-0.5 h-full transition-all duration-300 relative ${
                  activeTab === 'store' ? 'text-teal-600 scale-105 font-black' : 'text-slate-400 hover:text-slate-600 scale-100'
                }`}
              >
                <Store className="w-4.5 h-4.5" />
                <span className="text-[8px] font-bold tracking-wider uppercase">Store</span>
                {activeTab === 'store' && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-teal-600 shadow-md shadow-teal-600/50" />
                )}
              </button>

              <button
                onClick={() => setActiveTab('wishlist')}
                className={`flex flex-col items-center justify-center gap-0.5 h-full transition-all duration-300 relative ${
                  activeTab === 'wishlist' ? 'text-teal-600 scale-105 font-black' : 'text-slate-400 hover:text-slate-600 scale-100'
                }`}
              >
                <Heart className="w-4.5 h-4.5" />
                <span className="text-[8px] font-bold tracking-wider uppercase">Favorites</span>
                {activeTab === 'wishlist' && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-teal-600 shadow-md shadow-teal-600/50" />
                )}
              </button>

              <button
                onClick={() => setActiveTab('categories')}
                className={`flex flex-col items-center justify-center gap-0.5 h-full transition-all duration-300 relative ${
                  activeTab === 'categories' ? 'text-teal-600 scale-105 font-black' : 'text-slate-400 hover:text-slate-600 scale-100'
                }`}
              >
                <LayoutGrid className="w-4.5 h-4.5" />
                <span className="text-[8px] font-bold tracking-wider uppercase">Sectors</span>
                {activeTab === 'categories' && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-teal-600 shadow-md shadow-teal-600/50" />
                )}
              </button>

              <button
                onClick={() => setActiveTab('cart')}
                className={`flex flex-col items-center justify-center gap-0.5 h-full transition-all duration-300 relative ${
                  activeTab === 'cart' ? 'text-teal-600 scale-105 font-black' : 'text-slate-400 hover:text-slate-600 scale-100'
                }`}
              >
                <div className="relative">
                  <ShoppingBag className="w-4.5 h-4.5" />
                  {cartBadgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white font-black text-[7px] w-3.5 h-3.5 rounded-full flex items-center justify-center font-mono ring-2 ring-white">
                      {cartBadgeCount}
                    </span>
                  )}
                </div>
                <span className="text-[8px] font-bold tracking-wider uppercase">Cart</span>
                {activeTab === 'cart' && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-teal-600 shadow-md shadow-teal-600/50" />
                )}
              </button>

              <button
                onClick={() => setActiveTab('profile')}
                className={`flex flex-col items-center justify-center gap-0.5 h-full transition-all duration-300 relative ${
                  activeTab === 'profile' ? 'text-teal-600 scale-105 font-black' : 'text-slate-400 hover:text-slate-600 scale-100'
                }`}
              >
                <div className="relative">
                  <UserIcon className="w-4.5 h-4.5" />
                  {unreadStatusChanges.length > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white font-black text-[7px] w-3.5 h-3.5 rounded-full flex items-center justify-center font-mono ring-2 ring-white animate-pulse">
                      {unreadStatusChanges.length}
                    </span>
                  )}
                </div>
                <span className="text-[8px] font-bold tracking-wider uppercase">Account</span>
                {activeTab === 'profile' && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-teal-600 shadow-md shadow-teal-600/50" />
                )}
              </button>
            </motion.div>

          </div>
        )}

      </div>
    </DeviceFrame>
  );
}
