import { sendMockEmail } from './emailService';
import { Product, Advertisement } from '../types';

// Decoupled from Firebase SDK as requested, routing directly to custom Express server
let auth: any = null;
let db: any = null;
let isFirebaseAvailable = false;

export { auth, db, isFirebaseAvailable };

const SESSION_KEY = 'mobile_ecommerce_session_user';

// Local storage session utility
function getLocalSession() {
  try {
    const item = localStorage.getItem(SESSION_KEY);
    return item ? JSON.parse(item) : null;
  } catch {
    return null;
  }
}

function setLocalSession(user: any) {
  try {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch (error) {
    console.error('Failed to set local session:', error);
  }
}

// 1. Auth: Login
export const loginUser = async (email: string, password: string) => {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Invalid credentials or login failed');
  }

  const user = await response.json();
  const sessionUser = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    isMock: false // genuine Express backend-backed user session!
  };
  setLocalSession(sessionUser);
  return { user: sessionUser };
};

// 2. Auth: Register
export const registerUser = async (email: string, password: string, displayName: string) => {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, displayName })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Registration failed');
  }

  const user = await response.json();
  const sessionUser = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    isMock: false
  };
  setLocalSession(sessionUser);
  return { user: sessionUser };
};

// 3. Auth: Logout
export const logoutUser = async () => {
  setLocalSession(null);
};

// 4. Auth: Get Current Session
export const getCurrentSessionUser = () => {
  return getLocalSession();
};

// 5. Auth: Subscribe to Auth Changes
export const subscribeToAuth = (callback: (user: any) => void) => {
  let lastUser: any = undefined;

  const notify = (user: any) => {
    const lastUid = lastUser ? lastUser.uid : null;
    const nextUid = user ? user.uid : null;
    if (lastUid !== nextUid || lastUser === undefined) {
      lastUser = user;
      callback(user);
    }
  };

  const interval = setInterval(() => {
    const user = getLocalSession();
    notify(user);
  }, 400);

  // Trigger immediate call
  notify(getLocalSession());

  return () => clearInterval(interval);
};

// 6. Profiles: Get Profile
export const getUserProfile = async (uid: string) => {
  const response = await fetch(`/api/profile/${uid}`);
  if (!response.ok) {
    return null;
  }
  return await response.json();
};

// 7. Profiles: Update Profile
export const updateUserProfile = async (uid: string, data: any) => {
  const response = await fetch(`/api/profile/${uid}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });

  if (!response.ok) {
    throw new Error('Failed to update user profile on backend');
  }

  // Update locally stored session displayName/email if applicable
  const current = getLocalSession();
  if (current && current.uid === uid) {
    setLocalSession({
      ...current,
      displayName: data.displayName || current.displayName,
      email: data.email || current.email
    });
  }
};

// 8. Orders: Create Order
export const createOrder = async (orderData: any) => {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderData)
  });

  if (!response.ok) {
    throw new Error('Failed to save order to custom backend');
  }

  const result = await response.json();
  return result.id;
};

// 9. Orders: Get User Orders
export const getUserOrders = async (uid: string) => {
  const response = await fetch(`/api/orders?userId=${encodeURIComponent(uid)}`);
  if (!response.ok) {
    return [];
  }
  const orders = await response.json();
  return orders.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

// 10. Orders: Get Order By ID
export const getOrderById = async (orderId: string) => {
  const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`);
  if (!response.ok) {
    return null;
  }
  return await response.json();
};

// 11. Orders: Update Order Status
export const updateOrderStatus = async (orderId: string, status: 'processing' | 'shipped' | 'delivered') => {
  const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });

  if (!response.ok) {
    throw new Error('Failed to patch order status');
  }

  const updatedOrder = await response.json();

  // Send Mock Email Notification to user
  try {
    const profile = await getUserProfile(updatedOrder.userId);
    if (profile && profile.email) {
      const email = profile.email;
      const subject = `📦 Order Status Update: ${orderId} is now ${status.toUpperCase()}`;
      const body = `Hi ${profile.displayName || 'Valued Customer'},\n\nWe wanted to let you know that the status of your order ${orderId} has been updated to: ${status.toUpperCase()}.\n\nOrder Summary:\n- Order ID: ${orderId}\n- Items: ${updatedOrder.items ? updatedOrder.items.map((i: any) => `${i.name} x${i.quantity}`).join(', ') : 'Products'}\n- Shipping Address: ${updatedOrder.shippingAddress?.street || 'Saved Address'}, ${updatedOrder.shippingAddress?.city || ''}\n- Estimated Delivery: ${updatedOrder.estimatedDelivery || '3-5 business days'}\n- Total Paid: ₹${(updatedOrder.total || 0).toLocaleString()}\n\nThank you for choosing EasyFind0!\n\nBest regards,\nEasyFind0 Fulfillment Team`;
      sendMockEmail(email, subject, body, 'order_status');
    }
  } catch (err) {
    console.warn('Failed to dispatch order status update mock email:', err);
  }

  return updatedOrder;
};

// 12. Wishlist: Get Wishlist
export const getWishlist = async (uid: string): Promise<string[]> => {
  try {
    const response = await fetch(`/api/wishlist/${encodeURIComponent(uid)}`);
    if (!response.ok) return [];
    return await response.json();
  } catch {
    return [];
  }
};

// 13. Wishlist: Toggle Item
export const toggleWishlist = async (uid: string, productId: string) => {
  try {
    const response = await fetch(`/api/wishlist/${encodeURIComponent(uid)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId })
    });
    if (!response.ok) return [];
    return await response.json();
  } catch (error) {
    console.error('Failed toggleWishlist', error);
    return [];
  }
};

// 14. Product Reviews: Submit Review
export const submitProductReview = async (reviewData: {
  productId: string;
  userId: string;
  userDisplayName: string;
  rating: number;
  comment: string;
}) => {
  const response = await fetch('/api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reviewData)
  });

  if (!response.ok) {
    throw new Error('Failed to submit review');
  }

  const result = await response.json();
  return result.id;
};

// 15. Product Reviews: Get Reviews
export const getProductReviews = async (productId: string) => {
  const response = await fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`);
  if (!response.ok) {
    return [];
  }
  const reviews = await response.json();
  return reviews.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

// 16. Product Reviews: Get All Reviews
export const getAllProductReviews = async () => {
  const response = await fetch('/api/all-reviews');
  if (!response.ok) {
    return [];
  }
  return await response.json();
};

// 17. Security: Mock setupRecaptchaVerifier
export const setupRecaptchaVerifier = (containerId: string) => {
  return null;
};

// 18. Phone: Login
export const loginWithPhone = async (phoneNumber: string, appVerifier: any) => {
  const response = await fetch('/api/phone/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phoneNumber })
  });

  if (!response.ok) {
    throw new Error('Phone login initialization failed');
  }

  const result = await response.json();

  return {
    success: true,
    isMock: true,
    confirmationResult: {
      confirm: async (otpCode: string) => {
        const verifyRes = await fetch('/api/phone/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phoneNumber, code: otpCode })
        });
        if (!verifyRes.ok) {
          throw new Error('Invalid verification code');
        }
        const user = await verifyRes.json();
        const sessionUser = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          isMock: false
        };
        setLocalSession(sessionUser);
        return { user: sessionUser };
      },
      isMock: true
    }
  };
};

// 19. Phone: Verify OTP Code
export const verifyPhoneOtp = async (confirmationResult: any, otpCode: string, phoneNumber?: string) => {
  if (confirmationResult && typeof confirmationResult.confirm === 'function') {
    return await confirmationResult.confirm(otpCode);
  }
  throw new Error('Invalid verification method or credentials');
};

// 20. Marketing: Broadcast Promotion
export const broadcastPromotion = async (promo: { title: string; subtitle: string; description: string; code: string; discount: string }) => {
  const response = await fetch('/api/promotion/broadcast', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(promo)
  });

  if (!response.ok) {
    throw new Error('Failed to broadcast promotion to subscribers');
  }

  const result = await response.json();

  // Send Mock Emails from the browser side for client-side visual logging if desired
  let sentCount = 0;
  if (result.subscribers && Array.isArray(result.subscribers)) {
    for (const sub of result.subscribers) {
      const subject = `🔥 Exclusive Offer: ${promo.title} - Promo Code: ${promo.code}`;
      const body = `Hi ${sub.displayName},\n\nWe have just released an exciting new promotion at EasyFind0!\n\n✨ ${promo.title} — ${promo.subtitle}\n\n${promo.description}\n\n🎟️ Use promo code: ${promo.code} during checkout to receive your ${promo.discount} discount!\n\nThis exclusive offer is sent to you because you are subscribed to our newsletters. If you wish to manage your email preferences, please toggle 'Subscribe to Newsletters' in your Account Profile settings.\n\nThank you for being part of the EasyFind0 family!\n\nWarm regards,\nEasyFind0 Marketing Team`;
      sendMockEmail(sub.email, subject, body, 'promotion');
      sentCount++;
    }
  }

  return sentCount;
};

// 21. Custom Products: Add Custom Product
export const addCustomProduct = async (productData: Omit<Product, 'id' | 'rating' | 'reviewCount'>) => {
  const response = await fetch('/api/custom-products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(productData)
  });

  if (!response.ok) {
    throw new Error('Failed to create custom product');
  }

  return await response.json();
};

// 22. Custom Products: Get Custom Products
export const getCustomProducts = async (): Promise<Product[]> => {
  const response = await fetch('/api/custom-products');
  if (!response.ok) {
    return [];
  }
  return await response.json();
};

// 23. Custom Advertisements: Add Custom Advertisement
export const addCustomAdvertisement = async (adData: Omit<Advertisement, 'id'>) => {
  const response = await fetch('/api/advertisements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(adData)
  });

  if (!response.ok) {
    throw new Error('Failed to create custom advertisement');
  }

  return await response.json();
};

// 24. Custom Advertisements: Get Custom Advertisements
export const getCustomAdvertisements = async (): Promise<Advertisement[]> => {
  const response = await fetch('/api/advertisements');
  if (!response.ok) {
    return [];
  }
  return await response.json();
};

// 25. Custom Advertisements: Delete Custom Advertisement
export const deleteCustomAdvertisement = async (id: string): Promise<boolean> => {
  const response = await fetch(`/api/advertisements/${id}`, {
    method: 'DELETE'
  });
  return response.ok;
};
