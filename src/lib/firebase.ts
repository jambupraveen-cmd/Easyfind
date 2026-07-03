import { initializeApp, getApp, getApps } from 'firebase/app';
import { sendMockEmail } from './emailService';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser,
  signInWithPhoneNumber,
  RecaptchaVerifier
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where,
  orderBy
} from 'firebase/firestore';

import firebaseConfig from '@/firebase-applet-config.json';
import { Product } from '../types';

let app;
let auth: any;
let db: any;
let isFirebaseAvailable = false;

try {
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }
  auth = getAuth(app);
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  isFirebaseAvailable = true;
  console.log('Firebase successfully initialized!');
} catch (error) {
  console.warn('Firebase initialization failed, running with local mock fallback:', error);
}

// Fallback Mock State in Local Storage for full offline robustness
const MOCK_STORAGE_KEY_PREFIX = 'mobile_ecommerce_mock_';

function getMockItem(key: string, defaultValue: any) {
  try {
    const item = localStorage.getItem(MOCK_STORAGE_KEY_PREFIX + key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setMockItem(key: string, value: any) {
  try {
    localStorage.setItem(MOCK_STORAGE_KEY_PREFIX + key, JSON.stringify(value));
  } catch (error) {
    console.error('Failed to write mock data to localStorage:', error);
  }
}

export { auth, db, isFirebaseAvailable };

// Core authentication wrappers that fall back seamlessly
export const loginUser = async (email: string, password: string) => {
  const runMockLogin = (errMessage?: string) => {
    console.warn('Firebase login unavailable or operation-not-allowed. Falling back to sandbox auth:', errMessage);
    const mockUsers = getMockItem('users', {});
    const cleanEmail = email.toLowerCase().trim();
    if (mockUsers[cleanEmail] && mockUsers[cleanEmail].password === password) {
      const mockUser = mockUsers[cleanEmail];
      const sessionUser = {
        uid: mockUser.uid,
        email: mockUser.email,
        displayName: mockUser.displayName,
        isMock: true
      };
      setMockItem('current_session', sessionUser);
      return { user: sessionUser, isMock: true };
    }
    
    // Auto-create/register sandbox user for a perfectly frictionless UX
    const uid = 'mock_user_' + Math.random().toString(36).substring(2, 9);
    const newUser = {
      uid,
      email: cleanEmail,
      displayName: email.split('@')[0],
      password,
      addresses: [],
      cards: []
    };
    mockUsers[cleanEmail] = newUser;
    setMockItem('users', mockUsers);
    
    const sessionUser = {
      uid,
      email: cleanEmail,
      displayName: newUser.displayName,
      isMock: true
    };
    setMockItem('current_session', sessionUser);
    return { user: sessionUser, isMock: true };
  };

  if (isFirebaseAvailable && auth) {
    try {
      return await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed' || (err.message && err.message.includes('operation-not-allowed'))) {
        return runMockLogin(err.message);
      }
      throw err;
    }
  } else {
    return runMockLogin('Firebase not available');
  }
};

export const registerUser = async (email: string, password: string, displayName: string) => {
  const runMockRegister = (errMessage?: string) => {
    console.warn('Firebase signup unavailable or operation-not-allowed. Falling back to sandbox registration:', errMessage);
    const mockUsers = getMockItem('users', {});
    const cleanEmail = email.toLowerCase().trim();
    if (mockUsers[cleanEmail]) {
      throw new Error('Email already registered (Mock DB)');
    }
    const uid = 'mock_user_' + Math.random().toString(36).substring(2, 9);
    const newUser = {
      uid,
      email: cleanEmail,
      displayName,
      password,
      addresses: [],
      cards: []
    };
    mockUsers[cleanEmail] = newUser;
    setMockItem('users', mockUsers);
    
    // Auto-login after registration
    const sessionUser = { uid, email: cleanEmail, displayName, isMock: true };
    setMockItem('current_session', sessionUser);
    return { user: sessionUser, isMock: true };
  };

  if (isFirebaseAvailable && auth) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      // Create profile doc
      const profileDoc = doc(db, 'profiles', cred.user.uid);
      await setDoc(profileDoc, {
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: displayName,
        addresses: [],
        cards: []
      });
      return cred;
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed' || (err.message && err.message.includes('operation-not-allowed'))) {
        return runMockRegister(err.message);
      }
      throw err;
    }
  } else {
    return runMockRegister('Firebase not available');
  }
};

export const logoutUser = async () => {
  setMockItem('current_session', null);
  if (isFirebaseAvailable && auth) {
    try {
      return await signOut(auth);
    } catch (e) {
      console.warn('Firebase signOut failed, mock session cleared anyway:', e);
    }
  }
};

export const getCurrentSessionUser = () => {
  const mockSession = getMockItem('current_session', null);
  if (mockSession) return mockSession;
  if (isFirebaseAvailable && auth) {
    return auth.currentUser;
  }
  return null;
};

// Listen to auth state changes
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

  if (isFirebaseAvailable && auth) {
    const checkState = (firebaseUser: any) => {
      const mockSession = getMockItem('current_session', null);
      if (mockSession) {
        notify(mockSession);
      } else {
        notify(firebaseUser);
      }
    };

    // Listen to Firebase
    const unsub = onAuthStateChanged(auth, (user) => {
      checkState(user);
    });

    // Poll for mock session changes or logouts
    const interval = setInterval(() => {
      checkState(auth.currentUser);
    }, 500);

    return () => {
      unsub();
      clearInterval(interval);
    };
  } else {
    const checkInterval = setInterval(() => {
      const user = getMockItem('current_session', null);
      notify(user);
    }, 500);
    notify(getMockItem('current_session', null));
    return () => clearInterval(checkInterval);
  }
};

// Profile & Firestore operations
export const getUserProfile = async (uid: string) => {
  if (isFirebaseAvailable && db) {
    try {
      const docRef = doc(db, 'profiles', uid);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data();
      }
    } catch (e) {
      console.warn('getUserProfile from Firestore failed (possibly offline), falling back to local sandbox storage:', e);
    }
  }
  
  const mockUsers = getMockItem('users', {});
  for (const key in mockUsers) {
    if (mockUsers[key].uid === uid) {
      return mockUsers[key];
    }
  }
  return null;
};

export const updateUserProfile = async (uid: string, data: any) => {
  // Always update local storage first so offline/sandbox states are perfectly in sync
  const mockUsers = getMockItem('users', {});
  let found = false;
  for (const key in mockUsers) {
    if (mockUsers[key].uid === uid) {
      mockUsers[key] = { ...mockUsers[key], ...data };
      found = true;
      break;
    }
  }
  if (!found) {
    const email = data.email || `${uid}@luxecart-guest.com`;
    mockUsers[email.toLowerCase().trim()] = {
      uid,
      email,
      displayName: data.displayName || 'Authorized User',
      addresses: [],
      cards: [],
      ...data
    };
  }
  setMockItem('users', mockUsers);

  if (isFirebaseAvailable && db) {
    try {
      const docRef = doc(db, 'profiles', uid);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        await updateDoc(docRef, data);
      } else {
        await setDoc(docRef, {
          uid,
          email: data.email || '',
          displayName: data.displayName || 'Authorized User',
          addresses: data.addresses || [],
          cards: data.cards || []
        });
      }
    } catch (e) {
      console.warn('updateUserProfile in Firestore failed (possibly offline), saved locally:', e);
    }
  }
};

// Orders operations
export const createOrder = async (orderData: any) => {
  // Always record locally
  const mockOrders = getMockItem('orders', []);
  const newId = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
  const newOrder = {
    ...orderData,
    id: newId,
    createdAt: new Date().toISOString()
  };
  mockOrders.unshift(newOrder); // Add to beginning of list
  setMockItem('orders', mockOrders);

  if (isFirebaseAvailable && db) {
    try {
      const ordersCol = collection(db, 'orders');
      const docRef = await addDoc(ordersCol, {
        ...orderData,
        createdAt: new Date().toISOString()
      });
      return docRef.id;
    } catch (e) {
      console.warn('createOrder in Firestore failed (possibly offline), order saved locally only:', e);
    }
  }
  return newId;
};

export const getUserOrders = async (uid: string) => {
  if (isFirebaseAvailable && db) {
    try {
      const ordersCol = collection(db, 'orders');
      const q = query(ordersCol, where('userId', '==', uid));
      const snap = await getDocs(q);
      const orders: any[] = [];
      snap.forEach((doc) => {
        orders.push({ id: doc.id, ...doc.data() });
      });
      // Sort client side for Firestore standard queries without indexes
      return orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      console.warn('getUserOrders from Firestore failed (possibly offline), falling back to local sandbox orders:', e);
    }
  }
  const mockOrders = getMockItem('orders', []);
  return mockOrders.filter((ord: any) => ord.userId === uid);
};

export const getOrderById = async (orderId: string) => {
  if (isFirebaseAvailable && db) {
    try {
      const docRef = doc(db, 'orders', orderId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return { id: snap.id, ...snap.data() } as any;
      }
    } catch (e) {
      console.warn('getOrderById from Firestore failed:', e);
    }
  }
  const mockOrders = getMockItem('orders', []);
  return mockOrders.find((ord: any) => ord.id === orderId) || null;
};

export const updateOrderStatus = async (orderId: string, status: 'processing' | 'shipped' | 'delivered') => {
  // Update locally first
  const mockOrders = getMockItem('orders', []);
  const updatedOrders = mockOrders.map((ord: any) => {
    if (ord.id === orderId) {
      const trackingHistory = ord.trackingHistory || [];
      const title = status === 'shipped' ? 'Dispatched / Shipped' : 'Delivered at destination';
      const description = status === 'shipped' 
        ? 'Package cleared the distribution warehouse and is currently in transit with express carrier.'
        : 'The parcel was accepted by the recipient. Fully signed and finalized.';
      
      const newHistory = [
        { status, timestamp: new Date().toISOString(), title, description },
        ...trackingHistory
      ];
      return { ...ord, status, trackingHistory: newHistory };
    }
    return ord;
  });
  setMockItem('orders', updatedOrders);

  if (isFirebaseAvailable && db) {
    try {
      const docRef = doc(db, 'orders', orderId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const ordData = snap.data();
        const trackingHistory = ordData.trackingHistory || [];
        const title = status === 'shipped' ? 'Dispatched / Shipped' : 'Delivered at destination';
        const description = status === 'shipped' 
          ? 'Package cleared the distribution warehouse and is currently in transit with express carrier.'
          : 'The parcel was accepted by the recipient. Fully signed and finalized.';
        const newHistory = [
          { status, timestamp: new Date().toISOString(), title, description },
          ...trackingHistory
        ];
        await updateDoc(docRef, { status, trackingHistory: newHistory });
      }
    } catch (e) {
      console.warn('updateOrderStatus in Firestore failed:', e);
    }
  }

  // Trigger Mock Email Notification
  try {
    const targetOrder = mockOrders.find((ord: any) => ord.id === orderId);
    if (targetOrder) {
      const profile = await getUserProfile(targetOrder.userId);
      if (profile && profile.email) {
        const email = profile.email;
        const subject = `📦 Order Status Update: ${orderId} is now ${status.toUpperCase()}`;
        const body = `Hi ${profile.displayName || 'Valued Customer'},\n\nWe wanted to let you know that the status of your order ${orderId} has been updated to: ${status.toUpperCase()}.\n\nOrder Summary:\n- Order ID: ${orderId}\n- Items: ${targetOrder.items ? targetOrder.items.map((i: any) => `${i.name} x${i.quantity}`).join(', ') : 'Products'}\n- Shipping Address: ${targetOrder.shippingAddress?.street || 'Saved Address'}, ${targetOrder.shippingAddress?.city || ''}\n- Estimated Delivery: ${targetOrder.estimatedDelivery || '3-5 business days'}\n- Total Paid: ₹${(targetOrder.total || 0).toLocaleString()}\n\nThank you for choosing LuxeCart!\n\nBest regards,\nLuxeCart Fulfillment Team`;
        sendMockEmail(email, subject, body, 'order_status');
      }
    }
  } catch (err) {
    console.warn('Failed to dispatch order status update mock email:', err);
  }
};

// Wishlist helper (saved in local storage orfirestore)
export const getWishlist = (uid: string): string[] => {
  try {
    const lists = getMockItem('wishlists', {});
    return lists[uid] || [];
  } catch {
    return [];
  }
};

export const toggleWishlist = (uid: string, productId: string) => {
  try {
    const lists = getMockItem('wishlists', {});
    const currentList = lists[uid] || [];
    let newList;
    if (currentList.includes(productId)) {
      newList = currentList.filter((id: string) => id !== productId);
    } else {
      newList = [...currentList, productId];
    }
    lists[uid] = newList;
    setMockItem('wishlists', lists);
    return newList;
  } catch (error) {
    console.error('Failed toggleWishlist', error);
    return [];
  }
};

// Product Reviews operations
export const submitProductReview = async (reviewData: {
  productId: string;
  userId: string;
  userDisplayName: string;
  rating: number;
  comment: string;
}) => {
  if (isFirebaseAvailable && db) {
    const reviewsCol = collection(db, 'reviews');
    const docRef = await addDoc(reviewsCol, {
      ...reviewData,
      createdAt: new Date().toISOString()
    });
    return docRef.id;
  } else {
    const mockReviews = getMockItem('reviews', []);
    const newId = 'REV-' + Math.floor(100000 + Math.random() * 900000);
    const newReview = {
      ...reviewData,
      id: newId,
      createdAt: new Date().toISOString()
    };
    mockReviews.unshift(newReview);
    setMockItem('reviews', mockReviews);
    return newId;
  }
};

export const getProductReviews = async (productId: string) => {
  if (isFirebaseAvailable && db) {
    try {
      const reviewsCol = collection(db, 'reviews');
      const q = query(reviewsCol, where('productId', '==', productId));
      const snap = await getDocs(q);
      const reviews: any[] = [];
      snap.forEach((doc) => {
        reviews.push({ id: doc.id, ...doc.data() });
      });
      return reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      console.error('Error fetching reviews from Firestore', e);
      const mockReviews = getMockItem('reviews', []);
      return mockReviews.filter((rev: any) => rev.productId === productId);
    }
  } else {
    const mockReviews = getMockItem('reviews', []);
    return mockReviews.filter((rev: any) => rev.productId === productId);
  }
};

export const getAllProductReviews = async () => {
  if (isFirebaseAvailable && db) {
    try {
      const reviewsCol = collection(db, 'reviews');
      const snap = await getDocs(reviewsCol);
      const reviews: any[] = [];
      snap.forEach((doc) => {
        reviews.push({ id: doc.id, ...doc.data() });
      });
      return reviews;
    } catch (e) {
      console.error('Error fetching all reviews', e);
      const mockReviews = getMockItem('reviews', []);
      return mockReviews;
    }
  } else {
    const mockReviews = getMockItem('reviews', []);
    return mockReviews;
  }
};

// Setup Recaptcha Verifier safely on the browser
export const setupRecaptchaVerifier = (containerId: string) => {
  if (isFirebaseAvailable && auth && typeof window !== 'undefined') {
    try {
      // Clear previous Recaptcha widget if initialized
      const oldWidgetId = (window as any).recaptchaWidgetId;
      if (oldWidgetId !== undefined && (window as any).grecaptcha) {
        (window as any).grecaptcha.reset(oldWidgetId);
      }
      
      const verifier = new RecaptchaVerifier(auth, containerId, {
        size: 'invisible',
        callback: () => {
          // reCAPTCHA solved
        }
      });
      return verifier;
    } catch (e) {
      console.warn('RecaptchaVerifier initialization failed, fallback mode enabled:', e);
      return null;
    }
  }
  return null;
};

// Login with Phone Number
export const loginWithPhone = async (phoneNumber: string, appVerifier: any) => {
  if (isFirebaseAvailable && auth && appVerifier) {
    try {
      const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      return { success: true, confirmationResult };
    } catch (e: any) {
      console.error('Firebase signInWithPhoneNumber failed:', e);
      throw e;
    }
  } else {
    throw new Error('Firebase authentication or ReCAPTCHA verifier not available.');
  }
};

// Verify Phone OTP Code
export const verifyPhoneOtp = async (confirmationResult: any, otpCode: string, phoneNumber?: string) => {
  if (isFirebaseAvailable && auth && confirmationResult) {
    const cred = await confirmationResult.confirm(otpCode);
    
    // Ensure profile document exists in Firestore
    const profileDoc = doc(db, 'profiles', cred.user.uid);
    const snap = await getDoc(profileDoc);
    if (!snap.exists()) {
      await setDoc(profileDoc, {
        uid: cred.user.uid,
        email: cred.user.email || `${phoneNumber?.replace(/\D/g, '') || 'phone'}@luxecart-phone.com`,
        displayName: cred.user.displayName || `Phone User ${phoneNumber || ''}`,
        phoneNumber: phoneNumber || cred.user.phoneNumber || '',
        addresses: [],
        cards: []
      });
    }
    return cred;
  } else {
    throw new Error('Firebase authentication or confirmation result not available.');
  }
};

/**
 * Broadcasts a promotional alert to all users subscribed to the newsletter.
 */
export const broadcastPromotion = async (promo: { title: string; subtitle: string; description: string; code: string; discount: string }) => {
  const subscribers: { email: string; displayName: string }[] = [];

  // 1. Gather subscribers from mock/offline local storage users
  const mockUsers = getMockItem('users', {});
  for (const key in mockUsers) {
    const user = mockUsers[key];
    if (user.newsletterSubscribed && user.email) {
      subscribers.push({
        email: user.email.toLowerCase().trim(),
        displayName: user.displayName || 'LuxeCart Customer'
      });
    }
  }

  // 2. Gather subscribers from Firestore profiles if available
  if (isFirebaseAvailable && db) {
    try {
      const profilesCol = collection(db, 'profiles');
      const q = query(profilesCol, where('newsletterSubscribed', '==', true));
      const snap = await getDocs(q);
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.email) {
          const cleanEmail = data.email.toLowerCase().trim();
          if (!subscribers.some(s => s.email === cleanEmail)) {
            subscribers.push({
              email: cleanEmail,
              displayName: data.displayName || 'LuxeCart Customer'
            });
          }
        }
      });
    } catch (e) {
      console.warn('Failed to gather Firestore newsletter subscribers:', e);
    }
  }

  // 3. Trigger mock email notifications
  let sentCount = 0;
  for (const sub of subscribers) {
    const subject = `🔥 Exclusive Offer: ${promo.title} - Promo Code: ${promo.code}`;
    const body = `Hi ${sub.displayName},\n\nWe have just released an exciting new promotion at LuxeCart!\n\n✨ ${promo.title} — ${promo.subtitle}\n\n${promo.description}\n\n🎟️ Use promo code: ${promo.code} during checkout to receive your ${promo.discount} discount!\n\nThis exclusive offer is sent to you because you are subscribed to our newsletters. If you wish to manage your email preferences, please toggle 'Subscribe to Newsletters' in your Account Profile settings.\n\nThank you for being part of the LuxeCart family!\n\nWarm regards,\nLuxeCart Marketing Team`;
    
    sendMockEmail(sub.email, subject, body, 'promotion');
    sentCount++;
  }

  return sentCount;
};

// Add a custom product to Firestore or LocalStorage fallback
export const addCustomProduct = async (productData: Omit<Product, 'id' | 'rating' | 'reviewCount'>) => {
  const newId = 'prod-custom-' + Math.floor(100000 + Math.random() * 900000);
  const fullProduct = {
    ...productData,
    id: newId,
    rating: 5.0,
    reviewCount: 0,
    inStock: true
  };

  if (isFirebaseAvailable && db) {
    try {
      const productsCol = collection(db, 'products');
      await setDoc(doc(productsCol, newId), fullProduct);
      return fullProduct;
    } catch (e) {
      console.warn('Failed to add product to Firestore, using fallback:', e);
    }
  }

  // LocalStorage fallback
  const mockProducts = getMockItem('custom_products', []);
  mockProducts.push(fullProduct);
  setMockItem('custom_products', mockProducts);
  return fullProduct;
};

// Fetch custom products from Firestore or LocalStorage fallback
export const getCustomProducts = async (): Promise<Product[]> => {
  if (isFirebaseAvailable && db) {
    try {
      const productsCol = collection(db, 'products');
      const snap = await getDocs(productsCol);
      const list: Product[] = [];
      snap.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Product);
      });
      return list;
    } catch (e) {
      console.warn('Failed to fetch products from Firestore, using fallback:', e);
    }
  }

  return getMockItem('custom_products', []) as Product[];
};



