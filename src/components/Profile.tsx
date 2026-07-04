import React, { useState, useEffect } from 'react';
import { 
  User, Mail, Phone, MapPin, CreditCard, LogOut, Lock, LogIn, 
  UserPlus, ShieldCheck, Map, Trash2, Calendar, ShoppingBag, 
  ChevronRight, CircleDot, Clock, Truck, ShieldAlert, Landmark, Inbox,
  Plus, Image as ImageIcon, FileText, Tags, Check
} from 'lucide-react';
import { getMockEmailsForRecipient, clearMockEmailLogs, MockEmailLog } from '../lib/emailService';
import { 
  loginUser, registerUser, logoutUser, getUserProfile, 
  updateUserProfile, getUserOrders, isFirebaseAvailable,
  setupRecaptchaVerifier, loginWithPhone, verifyPhoneOtp,
  getOrderById, addCustomProduct, addCustomAdvertisement, getCustomAdvertisements, deleteCustomAdvertisement
} from '../lib/firebase';
import { Address, SavedCard, Order, Advertisement } from '../types';

interface ProfileProps {
  currentUser: any;
  onAuthChange: (user: any) => void;
  onSetCheckoutAddress?: (addr: Address) => void;
  onSetCheckoutCard?: (card: SavedCard) => void;
  onReviewProduct?: (productId: string) => void;
  initialOrderId?: string | null;
  onClearInitialOrder?: () => void;
  onBuyAgain?: (order: Order) => void;
  profileData?: any;
  orders?: Order[];
  onUpdateProfile?: (profile: any) => void;
  onUpdateOrders?: (orders: Order[]) => void;
  onRefreshProducts?: () => void;
}

export default function Profile({
  currentUser,
  onAuthChange,
  onReviewProduct,
  initialOrderId,
  onClearInitialOrder,
  onBuyAgain,
  profileData: propProfileData,
  orders: propOrders,
  onUpdateProfile,
  onUpdateOrders,
  onRefreshProducts,
}: ProfileProps) {
  // Authentication states
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Phone/OTP login states
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [verificationId, setVerificationId] = useState<any>(null); // confirmationResult
  const [otpSent, setOtpSent] = useState(false);
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [phoneNotice, setPhoneNotice] = useState('');

  // Handle sending OTP code
  const handleSendOtp = async (e: React.MouseEvent) => {
    e.preventDefault();
    setAuthError('');
    setPhoneNotice('');
    if (!phoneNumber) {
      setAuthError('Please enter a valid phone number with country code (e.g. +15550192834).');
      return;
    }
    setPhoneLoading(true);
    try {
      let verifier = (window as any).recaptchaVerifier;
      if (!verifier) {
        verifier = setupRecaptchaVerifier('recaptcha-container');
        if (verifier) {
          (window as any).recaptchaVerifier = verifier;
        }
      }

      const result = await loginWithPhone(phoneNumber, verifier);
      if (result.success) {
        setVerificationId(result.confirmationResult || result);
        setOtpSent(true);
        if (result.isMock) {
          setPhoneNotice('🧪 Sandbox Bypass Active: Enter any 6-digit code (e.g. 123456) to login immediately!');
        } else {
          setPhoneNotice('OTP Code successfully dispatched to ' + phoneNumber + '.');
        }
      }
    } catch (err: any) {
      console.error('Phone Login Send Error', err);
      const errMsg = err.message || '';
      if (errMsg.includes('auth/operation-not-allowed') || errMsg.includes('operation-not-allowed')) {
        setAuthError(
          "⚠️ Phone Sign-in Provider is not enabled in your Firebase Project.\n\n" +
          "To enable it:\n" +
          "1. Open your Firebase Console (for project celtic-bonfire-85jvd)\n" +
          "2. Click on 'Authentication' on the left sidebar\n" +
          "3. Select the 'Sign-in method' tab at the top\n" +
          "4. Click 'Add new provider' (or edit existing ones)\n" +
          "5. Click on 'Phone', turn on the 'Enable' toggle, and click 'Save'.\n\n" +
          "Once saved, try sending the OTP code again."
        );
      } else {
        setAuthError(errMsg || 'Failed to send OTP. Please check the phone number and try again.');
      }
    } finally {
      setPhoneLoading(false);
    }
  };

  // Handle verifying OTP code
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!otpCode) {
      setAuthError('Please enter the 6-digit verification code.');
      return;
    }
    setPhoneLoading(true);
    try {
      const result = await verifyPhoneOtp(verificationId, otpCode, phoneNumber);
      onAuthChange(result.user);
      // Clear state
      setPhoneNumber('');
      setOtpCode('');
      setOtpSent(false);
      setVerificationId(null);
      setPhoneNotice('');
    } catch (err: any) {
      console.error('Phone OTP Verification Error', err);
      setAuthError(err.message || 'The verification code provided is invalid.');
    } finally {
      setPhoneLoading(false);
    }
  };

  // Profile data states
  const [localProfileData, setLocalProfileData] = useState<any>(null);
  const [localOrders, setLocalOrders] = useState<Order[]>([]);
  const [profileLoading, setProfileLoading] = useState(false);

  const profileData = propProfileData !== undefined ? propProfileData : localProfileData;
  const orders = propOrders !== undefined ? propOrders : localOrders;

  const updateProfile = (newData: any) => {
    if (onUpdateProfile) {
      onUpdateProfile(newData);
    } else {
      setLocalProfileData(newData);
    }
  };

  const updateOrders = (newOrders: Order[]) => {
    if (onUpdateOrders) {
      onUpdateOrders(newOrders);
    } else {
      setLocalOrders(newOrders);
    }
  };
  
  // UI views inside profile: 'index' | 'addresses' | 'cards' | 'orders' | 'bank' | 'inbox' | 'vendor'
  const [subView, setSubView] = useState<'index' | 'addresses' | 'cards' | 'orders' | 'bank' | 'inbox' | 'vendor'>('index');
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);

  // Dynamic Product Insertion States
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodCategory, setProdCategory] = useState('Electronics');
  const [prodDescription, setProdDescription] = useState('');
  const [prodSpecs, setProdSpecs] = useState<[string, string][]>([
    ['Brand', 'EasyFind0 Signature'],
    ['Condition', 'New']
  ]);
  const [prodColors, setProdColors] = useState<string[]>(['Classic Black', 'Pure White']);
  const [prodSizes, setProdSizes] = useState<string[]>(['Standard']);
  const [prodImages, setProdImages] = useState<string[]>(['']);
  const [addProdLoading, setAddProdLoading] = useState(false);
  const [addProdError, setAddProdError] = useState('');
  const [addProdSuccess, setAddProdSuccess] = useState(false);

  // Dynamic Advertisement Insertion States
  const [vendorTab, setVendorTab] = useState<'products' | 'advertisements'>('products');
  const [adTitle, setAdTitle] = useState('');
  const [adSubtitle, setAdSubtitle] = useState('');
  const [adDescription, setAdDescription] = useState('');
  const [adImage, setAdImage] = useState('');
  const [adColor, setAdColor] = useState('from-blue-600/30 to-slate-900/40');
  const [adBadge, setAdBadge] = useState('SPECIAL OFFER');
  const [adCode, setAdCode] = useState('');
  const [adDiscount, setAdDiscount] = useState('');
  const [adLoading, setAdLoading] = useState(false);
  const [adError, setAdError] = useState('');
  const [adSuccess, setAdSuccess] = useState(false);
  const [customAdsList, setCustomAdsList] = useState<Advertisement[]>([]);

  const loadCustomAds = async () => {
    try {
      const ads = await getCustomAdvertisements();
      setCustomAdsList(ads || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (subView === 'vendor') {
      loadCustomAds();
    }
  }, [subView]);

  // Address editing states
  const [newAddr, setNewAddr] = useState<Partial<Address>>({
    name: '', street: '', city: '', state: '', zipCode: '', country: 'United States', isDefault: false
  });
  const [showAddAddrForm, setShowAddAddrForm] = useState(false);

  // Card editing states
  const [newCard, setNewCard] = useState({ cardholderName: '', number: '', expiryDate: '', cvv: '' });
  const [showAddCardForm, setShowAddCardForm] = useState(false);

  // Bank Transfer Account settings
  const [bankAccount, setBankAccount] = useState({
    bankName: 'Canara Bank',
    accountHolder: 'PRAVEEN KUMAR J',
    accountNumber: '33842200056416',
    ifsc: 'CNRB0013384',
  });

  useEffect(() => {
    if (profileData?.bankAccount) {
      setBankAccount({
        bankName: profileData.bankAccount.bankName || 'Canara Bank',
        accountHolder: profileData.bankAccount.accountHolder || 'PRAVEEN KUMAR J',
        accountNumber: profileData.bankAccount.accountNumber || '33842200056416',
        ifsc: profileData.bankAccount.ifsc || 'CNRB0013384',
      });
    }
  }, [profileData?.bankAccount]);

  // Fetch full profile info and orders
  const loadProfileAndOrders = async (uid: string) => {
    // Only show full screen loading spinner if we have no profile/orders yet for this user
    if (!profileData || profileData.uid !== uid || orders.length === 0) {
      setProfileLoading(true);
    }
    try {
      const profile = await getUserProfile(uid);
      if (profile) {
        updateProfile(profile);
      } else {
        // Init profile document if absent
        const initProfile = { uid, email: currentUser.email, displayName: currentUser.displayName || 'Guest User', addresses: [], cards: [] };
        await updateUserProfile(uid, initProfile);
        updateProfile(initProfile);
      }

      // Load orders
      const userOrders = await getUserOrders(uid);
      updateOrders(userOrders);
    } catch (e) {
      console.error('Error fetching profile details', e);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser?.uid) {
      if (!profileData || profileData.uid !== currentUser.uid) {
        loadProfileAndOrders(currentUser.uid);
      }
    } else {
      updateProfile(null);
      updateOrders([]);
    }
  }, [currentUser?.uid, profileData?.uid]);

  // Auto transition to tracking timeline when a checkout redirect occurs
  useEffect(() => {
    let active = true;
    if (initialOrderId) {
      const matched = orders.find(o => o.id === initialOrderId);
      if (matched) {
        setSubView('orders');
        setActiveOrder(matched);
        if (onClearInitialOrder) {
          onClearInitialOrder();
        }
      } else {
        // Direct query bypasses any collection sync latency
        getOrderById(initialOrderId).then((ord) => {
          if (ord && active) {
            setSubView('orders');
            setActiveOrder(ord);
            // Append it to our local orders state if not already there so it shows in the list too
            if (!orders.some(o => o.id === ord.id)) {
              updateOrders([ord, ...orders]);
            }
            if (onClearInitialOrder) {
              onClearInitialOrder();
            }
          }
        });
      }
    }
    return () => {
      active = false;
    };
  }, [initialOrderId, orders, onClearInitialOrder]);

  // Auth actions
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!email || !password) {
      setAuthError('Please fill out all login fields.');
      return;
    }
    setAuthLoading(true);
    try {
      const result = await loginUser(email, password);
      onAuthChange(result.user);
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed' || (err.message && err.message.includes('operation-not-allowed'))) {
        setAuthError('Email/Password login is not enabled in your Firebase Console yet. Please enable "Email/Password" in your Firebase console under Authentication > Sign-in method. You can also sign in instantly using our secure Phone/OTP login option above!');
      } else {
        setAuthError(err.message || 'Authentication failed. Please check credentials.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!email || !password || !displayName) {
      setAuthError('Please complete all fields to register.');
      return;
    }
    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    setAuthLoading(true);
    try {
      const result = await registerUser(email, password, displayName);
      onAuthChange(result.user);
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed' || (err.message && err.message.includes('operation-not-allowed'))) {
        setAuthError('Email/Password sign-up is not enabled in your Firebase Console yet. Please enable "Email/Password" in your Firebase console under Authentication > Sign-in method. You can also sign in instantly using our secure Phone/OTP login option above!');
      } else {
        setAuthError(err.message || 'Registration failed.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      onAuthChange(null);
      setSubView('index');
    } catch (e) {
      console.error('Logout error', e);
    }
  };

  const [recipientEmailsList, setRecipientEmailsList] = useState<MockEmailLog[]>([]);

  // Toggle newsletter subscription state
  const handleToggleNewsletter = async () => {
    if (!currentUser?.uid || !profileData) return;
    const currentSubscribed = !!profileData.newsletterSubscribed;
    const updatedSubscribed = !currentSubscribed;
    const updatedProfile = {
      ...profileData,
      newsletterSubscribed: updatedSubscribed
    };
    try {
      await updateUserProfile(currentUser.uid, updatedProfile);
      updateProfile(updatedProfile);
    } catch (e) {
      console.error('Error toggling newsletter subscription', e);
    }
  };

  // Keep simulated inbox lists updated
  useEffect(() => {
    if (currentUser?.email) {
      setRecipientEmailsList(getMockEmailsForRecipient(currentUser.email));
    }
  }, [subView, currentUser?.email]);

  useEffect(() => {
    const handleNewEmail = (e: Event) => {
      const customEvent = e as CustomEvent<MockEmailLog>;
      if (currentUser?.email && customEvent.detail.recipientEmail === currentUser.email.toLowerCase().trim()) {
        setRecipientEmailsList(prev => {
          // Avoid duplicates
          if (prev.some(item => item.id === customEvent.detail.id)) return prev;
          return [customEvent.detail, ...prev];
        });
      }
    };
    window.addEventListener('luxecart_new_email', handleNewEmail);
    return () => window.removeEventListener('luxecart_new_email', handleNewEmail);
  }, [currentUser?.email]);

  // Profile data updates
  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddr.name || !newAddr.street || !newAddr.city || !newAddr.state || !newAddr.zipCode) {
      alert('Please fill out all address fields.');
      return;
    }

    const createdAddr: Address = {
      id: 'addr_' + Math.random().toString(36).substring(2, 9),
      name: newAddr.name,
      street: newAddr.street,
      city: newAddr.city,
      state: newAddr.state,
      zipCode: newAddr.zipCode,
      country: newAddr.country || 'United States',
      isDefault: profileData?.addresses?.length === 0 || newAddr.isDefault || false
    };

    const updatedAddresses = [...(profileData?.addresses || [])];
    if (createdAddr.isDefault) {
      // Uncheck other defaults
      updatedAddresses.forEach(a => a.isDefault = false);
    }
    updatedAddresses.push(createdAddr);

    try {
      await updateUserProfile(currentUser.uid, { addresses: updatedAddresses });
      updateProfile({ ...profileData, addresses: updatedAddresses });
      setShowAddAddrForm(false);
      setNewAddr({ name: '', street: '', city: '', state: '', zipCode: '', country: 'United States', isDefault: false });
    } catch (e) {
      alert('Failed to save address.');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!confirm('Are you sure you want to delete this delivery address?')) return;
    const updatedAddresses = profileData.addresses.filter((a: Address) => a.id !== id);
    // Ensure at least one default if list is not empty
    if (updatedAddresses.length > 0 && !updatedAddresses.some((a: Address) => a.isDefault)) {
      updatedAddresses[0].isDefault = true;
    }
    try {
      await updateUserProfile(currentUser.uid, { addresses: updatedAddresses });
      updateProfile({ ...profileData, addresses: updatedAddresses });
    } catch (e) {
      alert('Failed deleting address');
    }
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNum = newCard.number.replace(/\D/g, '');
    if (!newCard.cardholderName || cleanNum.length < 15) {
      alert('Please enter a valid cardholder name and number.');
      return;
    }
    if (newCard.expiryDate.length < 5) {
      alert('Please enter a valid expiration date (MM/YY).');
      return;
    }

    // Identify card type
    let brand: SavedCard['brand'] = 'generic';
    if (cleanNum.startsWith('4')) brand = 'visa';
    else if (/^(5[1-5]|2[2-7])/.test(cleanNum)) brand = 'mastercard';
    else if (/^(34|37)/.test(cleanNum)) brand = 'amex';

    const maskedNum = `•••• •••• •••• ${cleanNum.substring(cleanNum.length - 4)}`;
    const createdCard: SavedCard = {
      id: 'card_' + Math.random().toString(36).substring(2, 9),
      cardholderName: newCard.cardholderName,
      number: maskedNum,
      expiryDate: newCard.expiryDate,
      brand
    };

    const updatedCards = [...(profileData?.cards || []), createdCard];
    try {
      await updateUserProfile(currentUser.uid, { cards: updatedCards });
      updateProfile({ ...profileData, cards: updatedCards });
      setShowAddCardForm(false);
      setNewCard({ cardholderName: '', number: '', expiryDate: '', cvv: '' });
    } catch (e) {
      alert('Failed saving credit card.');
    }
  };

  const handleDeleteCard = async (id: string) => {
    if (!confirm('Remove this saved card?')) return;
    const updatedCards = profileData.cards.filter((c: SavedCard) => c.id !== id);
    try {
      await updateUserProfile(currentUser.uid, { cards: updatedCards });
      updateProfile({ ...profileData, cards: updatedCards });
    } catch (e) {
      alert('Failed removing card.');
    }
  };

  const [saveBankStatus, setSaveBankStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');

  const handleSaveBankAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser?.uid) return;
    setSaveBankStatus('saving');
    try {
      const updatedBankAccount = {
        bankName: bankAccount.bankName.trim(),
        accountHolder: bankAccount.accountHolder.trim(),
        accountNumber: bankAccount.accountNumber.trim(),
        ifsc: bankAccount.ifsc.trim(),
      };
      await updateUserProfile(currentUser.uid, { bankAccount: updatedBankAccount });
      updateProfile({ ...profileData, bankAccount: updatedBankAccount });
      setSaveBankStatus('success');
      setTimeout(() => setSaveBankStatus('idle'), 3000);
    } catch (err) {
      console.error(err);
      setSaveBankStatus('error');
    }
  };

  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddProdError('');
    setAddProdSuccess(false);

    if (!prodName.trim()) {
      setAddProdError('Please enter a product name.');
      return;
    }
    const priceVal = parseFloat(prodPrice);
    if (isNaN(priceVal) || priceVal <= 0) {
      setAddProdError('Please enter a valid price (e.g. 299).');
      return;
    }

    // Convert input price from Rupees to Paise
    const priceInPaise = Math.round(priceVal * 100);

    // Clean image array. If none provided, use standard Unsplash tech placeholder
    let finalImages = prodImages.map(img => img.trim()).filter(img => img !== '');
    if (finalImages.length === 0) {
      finalImages = ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=600'];
    }

    // Construct specs object from specs tuples
    const specsObj: { [key: string]: string } = {};
    prodSpecs.forEach(([key, val]) => {
      if (key.trim() && val.trim()) {
        specsObj[key.trim()] = val.trim();
      }
    });

    const stockNum = parseInt(prodStock);
    const finalStock = isNaN(stockNum) ? 10 : stockNum;

    setAddProdLoading(true);
    try {
      await addCustomProduct({
        name: prodName.trim(),
        price: priceInPaise,
        description: prodDescription.trim() || 'No description provided.',
        category: prodCategory,
        images: finalImages,
        specs: specsObj,
        colors: prodColors.filter(c => c.trim() !== ''),
        sizes: prodSizes.filter(s => s.trim() !== ''),
        stock: finalStock,
        inStock: finalStock > 0
      });

      setAddProdSuccess(true);
      
      // Reset form fields
      setProdName('');
      setProdPrice('');
      setProdStock('10');
      setProdDescription('');
      setProdSpecs([
        ['Brand', 'EasyFind0 Signature'],
        ['Condition', 'New']
      ]);
      setProdColors(['Classic Black', 'Pure White']);
      setProdSizes(['Standard']);
      setProdImages(['']);

      // Call refresh callback so the store gets the new items immediately!
      if (onRefreshProducts) {
        onRefreshProducts();
      }
    } catch (err: any) {
      setAddProdError(err.message || 'An error occurred while creating the product.');
    } finally {
      setAddProdLoading(false);
    }
  };

  const handleCreateAdSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdError('');
    setAdSuccess(false);

    if (!adTitle.trim() || !adSubtitle.trim()) {
      setAdError('Please enter both Title and Subtitle.');
      return;
    }

    let finalAdImage = adImage.trim();
    if (!finalAdImage) {
      finalAdImage = 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80';
    }

    setAdLoading(true);
    try {
      await addCustomAdvertisement({
        title: adTitle.trim(),
        subtitle: adSubtitle.trim(),
        description: adDescription.trim() || 'Exclusive sandbox discount.',
        image: finalAdImage,
        color: adColor,
        badge: adBadge.trim() || 'ADVERTISEMENT',
        code: adCode.trim() || undefined,
        discount: adDiscount.trim() || undefined,
      });

      setAdSuccess(true);
      
      // Reset fields
      setAdTitle('');
      setAdSubtitle('');
      setAdDescription('');
      setAdImage('');
      setAdColor('from-blue-600/30 to-slate-900/40');
      setAdBadge('SPECIAL OFFER');
      setAdCode('');
      setAdDiscount('');

      // Refresh list in Profile and App
      await loadCustomAds();
      if (onRefreshProducts) {
        onRefreshProducts();
      }
    } catch (err: any) {
      setAdError(err.message || 'An error occurred while creating the advertisement.');
    } finally {
      setAdLoading(false);
    }
  };

  const handleDeleteAd = async (id: string) => {
    if (!confirm('Are you sure you want to delete this advertisement?')) return;
    try {
      const ok = await deleteCustomAdvertisement(id);
      if (ok) {
        await loadCustomAds();
        if (onRefreshProducts) {
          onRefreshProducts();
        }
      } else {
        alert('Failed to delete advertisement.');
      }
    } catch (e) {
      console.error(e);
      alert('Failed to delete advertisement.');
    }
  };

  // Render Authentication form if user not logged in
  if (!currentUser) {
    return (
      <div className="flex-1 overflow-y-auto bg-slate-950 p-6 flex flex-col justify-center min-h-full">
        <div className="w-full max-w-sm mx-auto space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mx-auto shadow-sm">
              <User className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-black tracking-tight text-slate-100 uppercase">
              {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="text-xs text-slate-400 font-medium">
              {authMode === 'login' 
                ? 'Sign in to manage orders, addresses, and saved cards securely.' 
                : 'Register today to begin placing secure, encrypted orders.'}
            </p>
          </div>

          {authError && (
            <div className="bg-rose-500/10 border border-rose-500/25 p-3 rounded-xl flex items-start gap-2.5 text-xs text-rose-300">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <p className="whitespace-pre-line leading-relaxed">{authError}</p>
            </div>
          )}

          <form onSubmit={authMode === 'login' ? handleLogin : handleRegister} className="space-y-3.5">
            {authMode === 'register' && (
              <div className="relative">
                <input
                  type="text"
                  placeholder="Full Name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 font-medium"
                />
                <User className="w-3.5 h-3.5 text-slate-500 absolute right-4 top-1/2 -translate-y-1/2" />
              </div>
            )}

            {/* Phone & OTP Login Block (Above the Gmail/Email Bar) */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-slate-200 font-black text-[10px] uppercase tracking-wider">
                <Phone className="w-3.5 h-3.5 text-teal-400" />
                <span>Quick Phone Sign In (OTP)</span>
              </div>
              
              <div className="space-y-2.5">
                <div className="relative flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="tel"
                      placeholder="Phone Number (e.g. +15550192834)"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 font-medium"
                    />
                    <Phone className="w-3.5 h-3.5 text-slate-500 absolute right-4 top-1/2 -translate-y-1/2" />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={phoneLoading}
                    className="px-3 bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/20 text-teal-400 font-bold text-[10px] rounded-xl transition-colors shrink-0 disabled:opacity-50"
                  >
                    {otpSent ? 'Resend' : 'Send OTP'}
                  </button>
                </div>

                {phoneNotice && (
                  <div className={`p-2.5 rounded-xl text-[10px] font-semibold flex items-center gap-1.5 transition-all animate-fadeIn ${
                    phoneNotice.includes('Sandbox') 
                      ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400' 
                      : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                  }`}>
                    <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${
                      phoneNotice.includes('Sandbox') ? 'text-amber-500' : 'text-emerald-500'
                    }`} />
                    <span>{phoneNotice}</span>
                  </div>
                )}

                {otpSent && (
                  <div className="space-y-2.5 animate-fadeIn">
                    <div className="relative">
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="6-Digit OTP"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 font-mono tracking-widest font-black"
                      />
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 absolute right-4 top-1/2 -translate-y-1/2" />
                    </div>

                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={phoneLoading}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95"
                    >
                      {phoneLoading ? (
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <LogIn className="w-3.5 h-3.5" /> VERIFY OTP & LOGIN
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div id="recaptcha-container" className="hidden" />
            </div>

            {/* Visual Divider to separate Email bar */}
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="flex-shrink mx-4 text-slate-500 text-[10px] font-bold uppercase tracking-wider">OR</span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            <div className="relative">
              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 font-medium"
              />
              <Mail className="w-3.5 h-3.5 text-slate-500 absolute right-4 top-1/2 -translate-y-1/2" />
            </div>

            <div className="relative">
              <input
                type="password"
                placeholder="Secure Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 font-medium"
              />
              <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-4 top-1/2 -translate-y-1/2" />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 bg-teal-500 hover:bg-teal-600 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-95"
            >
              {authLoading ? (
                <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
              ) : authMode === 'login' ? (
                <>
                  <LogIn className="w-4 h-4" /> SECURE SIGN IN
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" /> SECURE REGISTER
                </>
              )}
            </button>
          </form>

          {/* Toggle Login/Register */}
          <div className="text-center">
            <button
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login');
                setAuthError('');
              }}
              className="text-xs text-teal-450 hover:underline font-bold"
            >
              {authMode === 'login' 
                ? "Don't have an account? Sign up" 
                : 'Already have an account? Sign in'}
            </button>
          </div>

          {/* Offline Mock Info Badge */}
          <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 text-center text-[10px] text-slate-400 leading-relaxed shadow-sm">
            {!isFirebaseAvailable && (
              <p className="text-amber-400 mb-1 font-bold">⚠️ Firebase connection disabled</p>
            )}
            Sandbox auth mode is active. Enter any details to login/register instantly with offline persistence.
          </div>
        </div>
      </div>
    );
  }

  // Render Loading
  if (profileLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-4 border-teal-500/20 border-t-teal-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 pb-20 flex flex-col h-full">
      {/* PROFILE INDEX VIEW */}
      {subView === 'index' && (
        <>
          {/* Header Card */}
          <div className="bg-gradient-to-b from-slate-900 to-slate-950 p-6 border-b border-slate-800 text-center space-y-3 relative shadow-sm">
            <div className="w-16 h-16 rounded-full bg-teal-500/10 border-2 border-teal-500/20 flex items-center justify-center text-teal-400 mx-auto shadow-inner relative">
              <User className="w-8 h-8" />
              <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 border-2 border-slate-900" title="Online Session" />
            </div>

            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-slate-100 tracking-tight">{profileData?.displayName || currentUser.displayName || 'Authorized User'}</h3>
              {(profileData?.phoneNumber || currentUser.phoneNumber) && (
                <p className="text-xs text-teal-400 font-extrabold flex items-center justify-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-teal-500" /> {profileData?.phoneNumber || currentUser.phoneNumber}
                </p>
              )}
              <p className="text-xs text-slate-400 font-medium">{profileData?.email || currentUser.email}</p>
            </div>

            <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-teal-500/10 text-teal-300 border border-teal-500/20 px-2.5 py-1 rounded-full font-bold">
              <ShieldCheck className="w-3 h-3" /> Secure Account Session
            </span>
          </div>

          {/* Navigation Options List */}
          <div className="p-4 space-y-3 flex-1">
            <button
              onClick={() => setSubView('orders')}
              className="w-full flex items-center justify-between bg-slate-900 hover:bg-slate-800 border border-slate-800/80 p-4 rounded-xl transition-colors shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-500/10 rounded-lg text-teal-400 border border-teal-500/20">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-100">My Orders</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Track and view past order invoices</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {orders.length > 0 && (
                  <span className="text-[10px] font-mono bg-teal-500 text-slate-950 font-black px-1.5 py-0.5 rounded-md">
                    {orders.length}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            <button
              onClick={() => setSubView('addresses')}
              className="w-full flex items-center justify-between bg-slate-900 hover:bg-slate-800 border border-slate-800/80 p-4 rounded-xl transition-colors shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-500/10 rounded-lg text-teal-400 border border-teal-500/20">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-100">Address Book</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Manage receiver delivery locations</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {profileData?.addresses && (
                  <span className="text-[10px] font-mono text-slate-400 font-bold">
                    {profileData.addresses.length} Saved
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            <button
              onClick={() => setSubView('cards')}
              className="w-full flex items-center justify-between bg-slate-900 hover:bg-slate-800 border border-slate-800/80 p-4 rounded-xl transition-colors shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-500/10 rounded-lg text-teal-400 border border-teal-500/20">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-100">Payment Cards</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Secure payment methods configuration</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {profileData?.cards && (
                  <span className="text-[10px] font-mono text-slate-400 font-bold">
                    {profileData.cards.length} Configured
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            <button
              onClick={() => {
                setSubView('vendor');
                setAddProdSuccess(false);
                setAddProdError('');
              }}
              className="w-full flex items-center justify-between bg-slate-900 hover:bg-slate-800 border border-slate-800/80 p-4 rounded-xl transition-colors shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-500/10 rounded-lg text-teal-400 border border-teal-500/20">
                  <Plus className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-100">Seller Portal (Add Products)</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">List and register new products to the catalog</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono text-teal-400 bg-teal-400/10 border border-teal-400/20 px-2 py-0.5 rounded font-extrabold uppercase">
                  Add Item
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {/* Logout CTA */}
            <div className="pt-4 border-t border-slate-800">
              <button
                onClick={handleLogout}
                className="w-full py-3.5 bg-slate-900 border border-slate-800 text-slate-300 hover:text-teal-400 hover:border-teal-500/40 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <LogOut className="w-4 h-4 text-teal-400" /> SIGN OUT SECURE SESSION
              </button>
            </div>
          </div>
        </>
      )}

      {/* SIMULATED EMAIL INBOX VIEW */}
      {subView === 'inbox' && (
        <div className="p-4 space-y-4 flex-1 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <button onClick={() => setSubView('index')} className="text-xs text-teal-400 font-bold hover:underline flex items-center gap-0.5">
              <ChevronRight className="w-4 h-4 rotate-180" /> Back
            </button>
            <h3 className="text-sm font-bold text-slate-100">Simulated Inbox</h3>
            <button
              onClick={() => {
                clearMockEmailLogs();
                setRecipientEmailsList([]);
              }}
              className="text-[10px] text-rose-400 font-bold hover:underline border border-rose-500/10 bg-rose-500/5 px-2 py-1 rounded"
            >
              Clear Logs
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800/80 p-3.5 rounded-xl text-[11px] text-slate-400 leading-relaxed space-y-1 shadow-inner">
            <p className="text-teal-400 font-bold flex items-center gap-1">📬 Email Inbox Simulator for: <span className="text-slate-200">{currentUser?.email}</span></p>
            <p>This is a simulated mailbox. In this sandbox environment, emails are not dispatched over SMTP; instead, they are captured and displayed here to verify transactional receipts and promotional newsletters in real-time.</p>
          </div>

          {recipientEmailsList.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3.5 border border-dashed border-slate-800 rounded-2xl bg-slate-950/40">
              <div className="w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center text-slate-600">
                <Inbox className="w-6 h-6 text-slate-500" />
              </div>
              <div className="space-y-1 max-w-[240px]">
                <h4 className="text-xs font-bold text-slate-200">No Emails Received</h4>
                <p className="text-[10px] text-slate-500">Transactional receipts and promotional broadcasts will appear here in real-time as they are sent.</p>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-3 pb-6 scrollbar-none">
              {recipientEmailsList.map((email: MockEmailLog) => (
                <InboxEmailCard key={email.id} email={email} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADDRESSES BOOK VIEW */}
      {subView === 'addresses' && (
        <div className="p-4 space-y-4 flex-1 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <button onClick={() => setSubView('index')} className="text-xs text-teal-400 font-bold hover:underline flex items-center gap-0.5">
              <ChevronRight className="w-4 h-4 rotate-180" /> Back
            </button>
            <h3 className="text-sm font-bold text-slate-100">Delivery Addresses</h3>
            <div className="w-10" />
          </div>

          {/* Add Address Form overlay or button */}
          {showAddAddrForm ? (
            <form onSubmit={handleAddAddress} className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3 shadow-md">
              <span className="text-[10px] font-bold text-slate-500 uppercase">ADD ADDRESS FORM</span>
              <div className="space-y-2 text-xs">
                <input
                  type="text"
                  placeholder="Recipient Name"
                  value={newAddr.name}
                  onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 font-medium"
                />
                <input
                  type="text"
                  placeholder="Street address, Apt, Suite"
                  value={newAddr.street}
                  onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 font-medium"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="City"
                    value={newAddr.city}
                    onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 font-medium"
                  />
                  <input
                    type="text"
                    placeholder="State"
                    value={newAddr.state}
                    onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 font-medium"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Zip Code"
                  value={newAddr.zipCode}
                  onChange={(e) => setNewAddr({ ...newAddr, zipCode: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 font-medium"
                />
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddAddrForm(false)}
                  className="flex-1 py-2 border border-slate-800 rounded-lg text-xs text-slate-400 font-bold text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-teal-500 hover:bg-teal-600 text-slate-950 rounded-lg text-xs font-bold text-center"
                >
                  Save Location
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => setShowAddAddrForm(true)}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-teal-400 font-bold rounded-xl text-xs shadow-sm"
            >
              + Add New Location
            </button>
          )}

          {/* List existing */}
          <div className="space-y-2.5 overflow-y-auto flex-1 pb-4">
            {profileData?.addresses && profileData.addresses.length > 0 ? (
              profileData.addresses.map((addr: Address) => (
                <div key={addr.id} className="bg-slate-900 border border-slate-800/80 p-3.5 rounded-xl flex items-start justify-between shadow-sm">
                  <div className="text-xs text-left">
                    <p className="font-bold text-slate-100 flex items-center gap-1.5">
                      {addr.name}
                      {addr.isDefault && (
                        <span className="text-[8px] bg-teal-500/10 text-teal-400 px-1.5 py-0.5 rounded border border-teal-500/20 font-bold uppercase">Default</span>
                      )}
                    </p>
                    <p className="text-slate-300 mt-1">{addr.street}</p>
                    <p className="text-slate-400">{addr.city}, {addr.state} {addr.zipCode}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 text-center py-6">No saved locations in your address book yet.</p>
            )}
          </div>
        </div>
      )}

      {/* CARDS VIEW */}
      {subView === 'cards' && (
        <div className="p-4 space-y-4 flex-1 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <button onClick={() => setSubView('index')} className="text-xs text-teal-400 font-bold hover:underline flex items-center gap-0.5">
              <ChevronRight className="w-4 h-4 rotate-180" /> Back
            </button>
            <h3 className="text-sm font-bold text-slate-100">Payment Configurations</h3>
            <div className="w-10" />
          </div>

          {showAddCardForm ? (
            <form onSubmit={handleAddCard} className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3 shadow-md">
              <span className="text-[10px] font-bold text-slate-500 uppercase">ADD CARD DETAILS</span>
              <div className="space-y-2 text-xs">
                <input
                  type="text"
                  placeholder="Cardholder name"
                  value={newCard.cardholderName}
                  onChange={(e) => setNewCard({ ...newCard, cardholderName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 uppercase focus:outline-none focus:border-teal-500 font-mono font-bold"
                />
                <input
                  type="text"
                  placeholder="Card digits (16-digits)"
                  value={newCard.number}
                  onChange={(e) => setNewCard({ ...newCard, number: e.target.value.replace(/\D/g, '').substring(0, 16) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-mono font-bold"
                />
                <input
                  type="text"
                  placeholder="Expiry MM/YY"
                  value={newCard.expiryDate}
                  onChange={(e) => {
                    const clean = e.target.value.replace(/\D/g, '').substring(0, 4);
                    let formatted = clean;
                    if (clean.length > 2) formatted = clean.substring(0,2) + '/' + clean.substring(2);
                    setNewCard({ ...newCard, expiryDate: formatted });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-mono font-bold"
                />
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCardForm(false)}
                  className="flex-1 py-2 border border-slate-800 rounded-lg text-xs text-slate-400 font-bold text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-teal-500 hover:bg-teal-600 text-slate-950 rounded-lg text-xs font-bold text-center"
                >
                  Add Card
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => setShowAddCardForm(true)}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-teal-400 font-bold rounded-xl text-xs shadow-sm"
            >
              + Add Secure Payment Method
            </button>
          )}

          {/* List cards */}
          <div className="space-y-2.5 overflow-y-auto flex-1 pb-4">
            {profileData?.cards && profileData.cards.length > 0 ? (
              profileData.cards.map((card: SavedCard) => (
                <div key={card.id} className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-slate-950 rounded-lg text-xs font-mono font-black uppercase text-teal-400 tracking-widest border border-slate-800">
                      {card.brand}
                    </div>
                    <div className="text-xs text-left">
                      <p className="font-bold text-slate-100 uppercase tracking-wider font-mono">{card.number}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{card.cardholderName} • Exp: {card.expiryDate}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteCard(card.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 text-center py-6">No saved cards registered.</p>
            )}
          </div>
        </div>
      )}

      {/* ORDERS VIEW WITH LIVE INTERACTIVE TIMELINE */}
      {subView === 'orders' && (
        <div className="p-4 space-y-4 flex-1 flex flex-col h-full">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <button 
              onClick={() => {
                if (activeOrder) setActiveOrder(null);
                else setSubView('index');
              }} 
              className="text-xs text-teal-400 font-bold hover:underline flex items-center gap-0.5"
            >
              <ChevronRight className="w-4 h-4 rotate-180" /> Back
            </button>
            <h3 className="text-sm font-bold text-slate-100">
              {activeOrder ? 'Order Tracking Timeline' : 'My Purchases'}
            </h3>
            <div className="w-10" />
          </div>

          {activeOrder ? (
            /* ACTIVE SPECIFIC ORDER TRACKING SHEET */
            <div className="space-y-4 overflow-y-auto flex-1 pb-4">
              {/* Top Summary Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs shadow-sm">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <div className="text-left">
                    <p className="text-[10px] text-slate-500 uppercase font-mono font-bold">Invoice ID</p>
                    <p className="font-bold text-slate-100 font-mono">{activeOrder.id}</p>
                  </div>
                  <span className="text-[10px] font-mono bg-teal-500/10 text-teal-400 px-2.5 py-0.5 rounded-full uppercase border border-teal-500/20 font-bold">
                    {activeOrder.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 text-left">
                  <div>
                    <span className="text-slate-400 block font-semibold">Ordered On:</span>
                    <span className="text-slate-300 font-bold">{new Date(activeOrder.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Est. Delivery:</span>
                    <span className="text-slate-300 font-bold">{new Date(activeOrder.estimatedDelivery).toLocaleDateString()}</span>
                  </div>
                </div>

                {onBuyAgain && (
                  <button
                    onClick={() => onBuyAgain(activeOrder)}
                    className="w-full mt-2.5 py-2 bg-teal-500 hover:bg-teal-600 text-slate-950 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-wider shadow-sm"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" /> Buy This Order Again
                  </button>
                )}
              </div>

              {/* Items in Order */}
              <div className="space-y-1.5 text-left">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Items Ordered</span>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2.5 shadow-sm">
                  {activeOrder.items.map((it, idx) => (
                    <div key={idx} className="flex gap-2.5 items-center justify-between text-xs border-b border-slate-800 pb-2 last:border-0 last:pb-0">
                      <div className="flex gap-2.5 items-center flex-1 min-w-0">
                        <div className="w-10 h-10 rounded bg-slate-950 border border-slate-800 overflow-hidden shrink-0">
                          <img src={it.image} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-100 truncate">{it.name}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5 font-medium">
                            Qty: {it.quantity} • ₹{Number(it.price || 0).toLocaleString('en-IN')} each
                            {(it.selectedSize || it.selectedColor) && (
                              <span className="block text-[9px] text-slate-500 mt-0.5 font-semibold uppercase tracking-wider">
                                {it.selectedSize && `Size: ${it.selectedSize}`} {it.selectedColor && ` • Color: ${it.selectedColor}`}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      {onReviewProduct && (
                        <button
                          onClick={() => onReviewProduct(it.productId)}
                          className="px-2.5 py-1.5 bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/20 text-teal-400 font-extrabold text-[10px] rounded-lg transition-colors shrink-0"
                        >
                          Review Item
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* BEAUTIFUL TRACKING TIMELINE */}
              <div className="space-y-3 pt-1 text-left">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Live Shipments Progress</span>
                
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 relative overflow-hidden shadow-sm">
                  <div className="space-y-6 relative border-l-2 border-slate-800 ml-3 pl-6">
                    
                    {/* Event: Delivered */}
                    <div className="relative">
                      {/* Timeline status indicator */}
                      <span className={`absolute -left-[31px] top-0.5 p-1 rounded-full z-10 transition-colors ${
                        activeOrder.status === 'delivered' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-950 text-slate-500 border-2 border-slate-800'
                      }`}>
                        <CircleDot className="w-3.5 h-3.5" />
                      </span>
                      <div className="text-xs">
                        <h4 className={`font-bold ${activeOrder.status === 'delivered' ? 'text-slate-100' : 'text-slate-500'}`}>Delivered at destination</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed font-medium">The parcel was accepted by the recipient. Fully signed and finalized.</p>
                      </div>
                    </div>

                    {/* Event: Shipped */}
                    <div className="relative">
                      <span className={`absolute -left-[31px] top-0.5 p-1 rounded-full z-10 transition-colors ${
                        ['shipped', 'delivered'].includes(activeOrder.status) ? 'bg-teal-500 text-slate-950 animate-pulse' : 'bg-slate-950 text-slate-500 border-2 border-slate-800'
                      }`}>
                        <Truck className="w-3.5 h-3.5" />
                      </span>
                      <div className="text-xs">
                        <h4 className={`font-bold ${['shipped', 'delivered'].includes(activeOrder.status) ? 'text-slate-100' : 'text-slate-500'}`}>Dispatched / Shipped</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed font-medium">Package cleared the distribution warehouse and is currently in transit with express carrier.</p>
                      </div>
                    </div>

                    {/* Event: Processing */}
                    <div className="relative">
                      <span className={`absolute -left-[31px] top-0.5 p-1 rounded-full z-10 transition-colors ${
                        ['processing', 'shipped', 'delivered'].includes(activeOrder.status) ? 'bg-teal-500 text-slate-950' : 'bg-slate-950 text-slate-500 border-2 border-slate-800'
                      }`}>
                        <Clock className="w-3.5 h-3.5" />
                      </span>
                      <div className="text-xs">
                        <h4 className={`font-bold ${['processing', 'shipped', 'delivered'].includes(activeOrder.status) ? 'text-slate-100' : 'text-slate-500'}`}>Processing Inventory Allocation</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed font-medium">Quality control checks and customized item packaging are occurring at our storage facility.</p>
                      </div>
                    </div>

                    {/* Event: Authorized & Pending */}
                    <div className="relative">
                      <span className="absolute -left-[31px] top-0.5 p-1 rounded-full z-10 bg-teal-500 text-slate-950">
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </span>
                      <div className="text-xs">
                        <h4 className="font-bold text-slate-100">Payment Securely Settled</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed font-medium">Payment authorization cleared standard secure fraud checks and deposit settled.</p>
                      </div>
                    </div>

                  </div>
                </div>
              </div>

              {/* COMPREHENSIVE INVOICE RECEIPT */}
              <div className="space-y-1.5 pt-1 text-left">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Invoice & Billing Statement</span>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3.5 shadow-sm text-xs">
                  
                  {/* Delivery Address */}
                  {activeOrder.shippingAddress && (
                    <div className="border-b border-slate-800 pb-3">
                      <p className="text-[10px] uppercase font-bold text-slate-500 font-mono tracking-wider mb-1">Shipping Destination</p>
                      <p className="font-bold text-slate-200">{activeOrder.shippingAddress.name}</p>
                      <p className="text-slate-400 text-[11px] font-medium leading-relaxed mt-0.5">
                        {activeOrder.shippingAddress.street}, {activeOrder.shippingAddress.city}, {activeOrder.shippingAddress.state} {activeOrder.shippingAddress.zipCode}, {activeOrder.shippingAddress.country}
                      </p>
                    </div>
                  )}

                  {/* Payment Details */}
                  {activeOrder.paymentMethod && (
                    <div className="border-b border-slate-800 pb-3">
                      <p className="text-[10px] uppercase font-bold text-slate-500 font-mono tracking-wider mb-1">Payment Channel</p>
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 mt-0.5">
                        <span className="uppercase font-extrabold text-teal-400 tracking-wider bg-teal-500/10 border border-teal-500/20 px-1.5 py-0.5 rounded text-[9px]">
                          {activeOrder.paymentMethod.brand === 'cod' ? 'Cash On Delivery' : activeOrder.paymentMethod.brand}
                        </span>
                        {activeOrder.paymentMethod.brand !== 'cod' && (
                          <span className="font-mono text-slate-200 font-bold">•••• {activeOrder.paymentMethod.last4}</span>
                        )}
                        <span className="text-emerald-400 font-bold ml-auto flex items-center gap-0.5 text-[10px]">
                          ● Fully Cleared
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Pricing Breakdown */}
                  <div className="space-y-1.5">
                    <p className="text-[10px] uppercase font-bold text-slate-500 font-mono tracking-wider mb-1.5">Financial Breakdown</p>
                    <div className="flex justify-between items-center text-[11px] text-slate-400 font-medium">
                      <span>Items Subtotal</span>
                      <span className="font-mono text-slate-200">₹{Number(activeOrder.subtotal || 0).toLocaleString('en-IN')}</span>
                    </div>
                    {activeOrder.discount > 0 && (
                      <div className="flex justify-between items-center text-[11px] text-teal-400 font-semibold">
                        <span>Coupon Discount Applied</span>
                        <span className="font-mono">-₹{Number(activeOrder.discount).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center text-[11px] text-slate-400 font-medium">
                      <span>Express Shipping & Handling</span>
                      <span className="font-mono text-slate-200">
                        {activeOrder.shipping > 0 ? `₹${Number(activeOrder.shipping).toLocaleString('en-IN')}` : 'FREE'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[11px] text-slate-400 font-medium pb-2 border-b border-slate-800">
                      <span>Secure Gateway GST (18%)</span>
                      <span className="font-mono text-slate-200">₹{Number(activeOrder.tax || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs font-black text-slate-100 pt-1">
                      <span className="text-slate-300 uppercase tracking-wider font-bold">Statement Total</span>
                      <span className="font-mono text-teal-400 text-sm font-black">₹{Number(activeOrder.total || 0).toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          ) : (
            /* LIST OF ALL PAST ORDERS */
            <div className="space-y-2.5 overflow-y-auto flex-1 pb-4">
              {orders.length > 0 ? (
                orders.map((ord: Order) => (
                  <div
                    key={ord.id}
                    onClick={() => setActiveOrder(ord)}
                    className="bg-slate-900 hover:bg-slate-800/80 border border-slate-800 p-3.5 rounded-xl flex flex-col gap-3 cursor-pointer transition-colors shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div className="space-y-1 text-left min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-slate-100">{ord.id}</span>
                          <span className="text-[9px] uppercase font-bold font-mono tracking-wider bg-teal-500/10 text-teal-400 px-2 py-0.5 rounded border border-teal-500/20">
                            {ord.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-semibold font-mono">
                          {new Date(ord.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right flex items-center gap-2.5 shrink-0">
                        <div className="text-right">
                          <span className="text-[9px] text-slate-450 uppercase font-bold font-mono tracking-wider block">Total Paid</span>
                          <strong className="text-teal-400 font-black text-xs font-mono">₹{Number(ord.total || 0).toLocaleString('en-IN')}</strong>
                        </div>
                        {onBuyAgain && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onBuyAgain(ord);
                            }}
                            className="py-1.5 px-2.5 bg-teal-500 hover:bg-teal-600 active:scale-95 text-slate-950 rounded-lg transition-all flex items-center gap-1 text-[9px] font-black uppercase tracking-wider shadow-sm"
                          >
                            <ShoppingBag className="w-3 h-3" /> Buy Again
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Miniature thumbnail row of ordered items */}
                    <div className="flex items-center gap-1.5 border-t border-slate-800/80 pt-2.5">
                      <div className="flex -space-x-2 overflow-hidden">
                        {ord.items && ord.items.slice(0, 4).map((it, idx) => (
                          <div key={idx} className="w-7 h-7 rounded-full border border-slate-950 bg-slate-900 overflow-hidden shrink-0 shadow-sm">
                            <img src={it.image} alt="" className="w-full h-full object-cover" />
                          </div>
                        ))}
                        {ord.items && ord.items.length > 4 && (
                          <div className="w-7 h-7 rounded-full border border-slate-950 bg-slate-900 flex items-center justify-center text-[9px] font-black text-slate-450 shrink-0 shadow-sm font-mono">
                            +{ord.items.length - 4}
                          </div>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 font-semibold truncate flex-1 ml-1 text-left">
                        {ord.items ? ord.items.map(it => `${it.name} (x${it.quantity})`).join(', ') : 'No items recorded'}
                      </p>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500 ml-auto shrink-0" />
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center text-xs space-y-2.5">
                  <ShoppingBag className="w-8 h-8 text-slate-500 animate-pulse" />
                  <p className="text-slate-400 font-bold">No purchase records registered yet.</p>
                  <p className="text-[11px] text-slate-500 max-w-xs leading-relaxed font-medium">Fill your shopping bag and proceed to secure checkout to generate your first invoice.</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* DIRECT BANK TRANSFER CONFIGURATION VIEW */}
      {subView === 'bank' && (
        <div className="p-4 space-y-4 flex-1 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <button onClick={() => setSubView('index')} className="text-xs text-teal-400 font-bold hover:underline flex items-center gap-0.5">
              <ChevronRight className="w-4 h-4 rotate-180" /> Back
            </button>
            <h3 className="text-sm font-bold text-slate-100">Merchant Bank Settings</h3>
            <div className="w-10" />
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-4 shadow-md">
            <div>
              <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider font-mono">Direct Bank Transfer Account</span>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed font-medium">
                Set up the bank account details displayed to customers during checkout when they select the "Direct Bank Transfer" payment method.
              </p>
            </div>

            <form onSubmit={handleSaveBankAccount} className="space-y-3.5">
              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-[9px] uppercase font-black tracking-wider text-slate-450 block mb-1 font-mono">Account Holder Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={bankAccount.accountHolder}
                    onChange={(e) => setBankAccount({ ...bankAccount, accountHolder: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-medium"
                  />
                </div>

                <div>
                  <label className="text-[9px] uppercase font-black tracking-wider text-slate-450 block mb-1 font-mono">Bank Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. State Bank of India"
                    value={bankAccount.bankName}
                    onChange={(e) => setBankAccount({ ...bankAccount, bankName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-medium"
                  />
                </div>

                <div>
                  <label className="text-[9px] uppercase font-black tracking-wider text-slate-450 block mb-1 font-mono">Account Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1234567890"
                    value={bankAccount.accountNumber}
                    onChange={(e) => setBankAccount({ ...bankAccount, accountNumber: e.target.value.replace(/\D/g, '') })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-[9px] uppercase font-black tracking-wider text-slate-450 block mb-1 font-mono">IFSC Code / Routing Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SBIN0001234"
                    value={bankAccount.ifsc}
                    onChange={(e) => setBankAccount({ ...bankAccount, ifsc: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-mono font-bold"
                  />
                </div>
              </div>

              {saveBankStatus === 'success' && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-2.5 rounded-lg text-[10px] text-center font-bold font-mono">
                  ✓ Bank account details successfully synchronized!
                </div>
              )}

              {saveBankStatus === 'error' && (
                <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-2.5 rounded-lg text-[10px] text-center font-bold font-mono">
                  ✗ Failed synchronizing details. Please try again.
                </div>
              )}

              <button
                type="submit"
                disabled={saveBankStatus === 'saving'}
                className="w-full py-2.5 bg-teal-500 hover:bg-teal-600 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
              >
                {saveBankStatus === 'saving' ? 'Synchronizing...' : 'Save Bank Details'}
              </button>
            </form>
          </div>
        </div>
      )}

      {subView === 'vendor' && (
        <div className="p-4 space-y-4 flex-1 flex flex-col h-full overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 shrink-0">
            <button 
              onClick={() => setSubView('index')} 
              className="text-xs text-teal-400 font-bold hover:underline flex items-center gap-0.5"
            >
              <ChevronRight className="w-4 h-4 rotate-180" /> Back
            </button>
            <h3 className="text-sm font-bold text-slate-100">Seller Portal</h3>
            <div className="w-10" />
          </div>

          {/* Seller Portal Tab Switcher */}
          <div className="flex border-b border-slate-850 shrink-0">
            <button
              onClick={() => setVendorTab('products')}
              className={`flex-1 py-2 text-center text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                vendorTab === 'products'
                  ? 'border-teal-500 text-teal-400 font-black'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              📦 Products
            </button>
            <button
              onClick={() => setVendorTab('advertisements')}
              className={`flex-1 py-2 text-center text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                vendorTab === 'advertisements'
                  ? 'border-teal-500 text-teal-400 font-black'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              📢 Advertisements
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-4 shadow-md overflow-y-auto flex-1 pb-16 scrollbar-none">
            {vendorTab === 'products' ? (
              <>
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">Product Registration Form</span>
                  {isFirebaseAvailable ? (
                    <span className="text-[8px] font-mono text-teal-400 bg-teal-500/10 border border-teal-500/20 px-1.5 py-0.5 rounded font-bold uppercase">Cloud Connected</span>
                  ) : (
                    <span className="text-[8px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded font-bold uppercase">Local Sandbox Storage</span>
                  )}
                </div>

                {addProdSuccess && (
                  <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-3 rounded-xl text-xs space-y-1">
                    <p className="font-bold">✓ Product successfully listed!</p>
                    <p className="text-[10px] text-slate-400">Your new item is now live in the store database and available for purchase.</p>
                  </div>
                )}

                {addProdError && (
                  <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-3 rounded-xl text-xs flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                    <p>{addProdError}</p>
                  </div>
                )}

                <form onSubmit={handleAddProductSubmit} className="space-y-4 text-xs text-slate-200 pb-4">
                  {/* Product Name */}
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Product Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. AeroGlide Elite Wireless Headphones"
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-medium"
                    />
                  </div>

                  {/* Price, Stock and Category */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Price (in ₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder="e.g. 299.99"
                        value={prodPrice}
                        onChange={(e) => setProdPrice(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-mono font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Stock Count</label>
                      <input
                        type="number"
                        required
                        min="0"
                        placeholder="e.g. 10"
                        value={prodStock}
                        onChange={(e) => setProdStock(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-mono font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Category</label>
                      <select
                        value={prodCategory}
                        onChange={(e) => setProdCategory(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-150 focus:outline-none focus:border-teal-500 font-medium"
                      >
                        <option value="Electronics">Electronics</option>
                        <option value="Tech Gadgets">Tech Gadgets</option>
                        <option value="Bags">Bags</option>
                        <option value="Home & Office">Home & Office</option>
                        <option value="Kids Wear">Kids Wear</option>
                        <option value="Home Needs">Home Needs</option>
                        <option value="Men Fashion">Men Fashion</option>
                        <option value="Women Fashion">Women Fashion</option>
                        <option value="Accessories">Accessories</option>
                        <option value="Makeup">Makeup</option>
                        <option value="Skin Care">Skin Care</option>
                      </select>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Product Description</label>
                    <textarea
                      placeholder="Provide a compelling description with details about this product..."
                      value={prodDescription}
                      onChange={(e) => setProdDescription(e.target.value)}
                      rows={3}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-medium resize-none"
                    />
                  </div>

                  {/* Product Images */}
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Product Images (URLs)</label>
                    {prodImages.map((img, idx) => (
                      <div key={idx} className="flex gap-2 items-center">
                        <input
                          type="text"
                          placeholder="https://images.unsplash.com/photo-..."
                          value={img}
                          onChange={(e) => {
                            const next = [...prodImages];
                            next[idx] = e.target.value;
                            setProdImages(next);
                          }}
                          className="flex-1 bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-teal-500 text-[11px] font-mono"
                        />
                        {prodImages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setProdImages(prodImages.filter((_, i) => i !== idx));
                            }}
                            className="p-2 text-rose-500 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setProdImages([...prodImages, ''])}
                      className="text-[10px] text-teal-400 font-bold flex items-center gap-1 hover:underline"
                    >
                      <Plus className="w-3 h-3" /> Add Image URL Row
                    </button>
                  </div>

                  {/* Colors */}
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Available Colors</label>
                    <input
                      type="text"
                      placeholder="e.g. Classic Black, Silver Gray, Arctic White"
                      value={prodColors.join(', ')}
                      onChange={(e) => setProdColors(e.target.value.split(',').map(s => s.trim()))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  {/* Sizes */}
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Available Sizes (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Standard, Small, Large"
                      value={prodSizes.join(', ')}
                      onChange={(e) => setProdSizes(e.target.value.split(',').map(s => s.trim()))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  {/* Specifications / Specs Builder */}
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Product Specifications (Key / Value)</label>
                    <div className="space-y-2">
                      {prodSpecs.map(([key, val], idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <input
                            type="text"
                            placeholder="Spec Name (e.g. Weight)"
                            value={key}
                            onChange={(e) => {
                              const next = [...prodSpecs];
                              next[idx] = [e.target.value, val];
                              setProdSpecs(next);
                            }}
                            className="w-1/2 bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-teal-500 text-[11px]"
                          />
                          <input
                            type="text"
                            placeholder="Spec Value (e.g. 250g)"
                            value={val}
                            onChange={(e) => {
                              const next = [...prodSpecs];
                              next[idx] = [key, e.target.value];
                              setProdSpecs(next);
                            }}
                            className="w-1/2 bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-teal-500 text-[11px]"
                          />
                          {prodSpecs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setProdSpecs(prodSpecs.filter((_, i) => i !== idx));
                              }}
                              className="p-2 text-rose-500 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setProdSpecs([...prodSpecs, ['', '']])}
                      className="text-[10px] text-teal-400 font-bold flex items-center gap-1 hover:underline"
                    >
                      <Plus className="w-3 h-3" /> Add Specification Row
                    </button>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={addProdLoading}
                    className="w-full py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
                  >
                    {addProdLoading ? (
                      <>
                        <span className="w-3.5 h-3.5 border border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Listing Product...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>List Product to Catalog</span>
                      </>
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">Create New Advertisement / Campaign</span>
                  {isFirebaseAvailable ? (
                    <span className="text-[8px] font-mono text-teal-400 bg-teal-500/10 border border-teal-500/20 px-1.5 py-0.5 rounded font-bold uppercase">Cloud Connected</span>
                  ) : (
                    <span className="text-[8px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded font-bold uppercase">Local Sandbox Storage</span>
                  )}
                </div>

                {adSuccess && (
                  <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-3 rounded-xl text-xs space-y-1">
                    <p className="font-bold">✓ Advertisement successfully launched!</p>
                    <p className="text-[10px] text-slate-400">Your campaign is live and will now display inside the main store carousel.</p>
                  </div>
                )}

                {adError && (
                  <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-3 rounded-xl text-xs flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                    <p>{adError}</p>
                  </div>
                )}

                <form onSubmit={handleCreateAdSubmit} className="space-y-4 text-xs text-slate-200 pb-4">
                  {/* Campaign Title */}
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Campaign Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. ULTRALIGHT PRO S"
                      value={adTitle}
                      onChange={(e) => setAdTitle(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-bold uppercase"
                    />
                  </div>

                  {/* Campaign Subtitle */}
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Campaign Subtitle</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Pure Carbon Fiber Frame"
                      value={adSubtitle}
                      onChange={(e) => setAdSubtitle(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  {/* Description */}
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Description</label>
                    <textarea
                      rows={3}
                      placeholder="e.g. Engineered with aerospace precision to sustain maximum comfort during intensive use cases."
                      value={adDescription}
                      onChange={(e) => setAdDescription(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  {/* Image URL */}
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Campaign Banner Image URL</label>
                    <input
                      type="url"
                      placeholder="e.g. https://images.unsplash.com/... (or blank for default)"
                      value={adImage}
                      onChange={(e) => setAdImage(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-mono text-[10px]"
                    />
                  </div>

                  {/* Preset Colors Picker */}
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono mb-1.5">Background Gradient Theme</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { name: 'Blue Twilight', value: 'from-blue-600/30 to-slate-900/40', style: 'bg-gradient-to-r from-blue-600/40 to-slate-900/50 text-white' },
                        { name: 'Teal Emerald', value: 'from-teal-600/30 to-slate-900/40', style: 'bg-gradient-to-r from-teal-600/40 to-slate-900/50 text-white' },
                        { name: 'Rose Carbon', value: 'from-rose-600/30 to-slate-900/40', style: 'bg-gradient-to-r from-rose-600/40 to-slate-900/50 text-white' },
                        { name: 'Amber Gold', value: 'from-amber-600/30 to-slate-900/40', style: 'bg-gradient-to-r from-amber-600/40 to-slate-900/50 text-white' },
                        { name: 'Violet Velvet', value: 'from-violet-600/30 to-slate-900/40', style: 'bg-gradient-to-r from-violet-600/40 to-slate-900/50 text-white' },
                        { name: 'Dark Void', value: 'from-slate-800/50 to-slate-950/80', style: 'bg-gradient-to-r from-slate-800/60 to-slate-950/90 text-white' }
                      ].map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => setAdColor(preset.value)}
                          className={`p-2 rounded-lg border text-[10px] font-bold text-center flex items-center justify-between ${preset.style} ${
                            adColor === preset.value ? 'border-teal-400 ring-1 ring-teal-400/40' : 'border-slate-800 hover:border-slate-700 font-medium'
                          }`}
                        >
                          <span>{preset.name}</span>
                          {adColor === preset.value && <Check className="w-3.5 h-3.5 text-teal-400 shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    {/* Badge */}
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Campaign Badge</label>
                      <input
                        type="text"
                        placeholder="e.g. SPECIAL OFFER"
                        value={adBadge}
                        onChange={(e) => setAdBadge(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-bold uppercase"
                      />
                    </div>

                    {/* Discount Value */}
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Discount Value</label>
                      <input
                        type="text"
                        placeholder="e.g. 20% OFF"
                        value={adDiscount}
                        onChange={(e) => setAdDiscount(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-bold"
                      />
                    </div>
                  </div>

                  {/* Promo Code */}
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-black tracking-wider text-slate-400 block font-mono">Promo Coupon Code</label>
                    <input
                      type="text"
                      placeholder="e.g. SAVE20"
                      value={adCode}
                      onChange={(e) => setAdCode(e.target.value.toUpperCase())}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-teal-500 font-mono font-bold"
                    />
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={adLoading}
                    className="w-full py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
                  >
                    {adLoading ? (
                      <>
                        <span className="w-3.5 h-3.5 border border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Launching Campaign...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Launch Campaign to Carousel</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Campaign Management list */}
                <div className="space-y-3.5 pt-4 border-t border-slate-800">
                  <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider font-mono">Active Custom Campaigns ({customAdsList.length})</h4>
                  
                  {customAdsList.length === 0 ? (
                    <p className="text-[10px] text-slate-500 italic font-mono text-center py-4 bg-slate-950/40 rounded-xl border border-dashed border-slate-850">No custom advertisements launched yet. Create one above to see it live.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {customAdsList.map((ad) => (
                        <div key={ad.id} className="bg-slate-950 border border-slate-850 p-3 rounded-xl flex items-center justify-between gap-3 shadow-md">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <img
                              src={ad.image}
                              alt={ad.title}
                              className="w-10 h-10 object-cover rounded-lg border border-slate-800 shrink-0"
                              referrerPolicy="no-referrer"
                            />
                            <div className="text-left overflow-hidden">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase tracking-wider bg-teal-500/10 text-teal-400 border border-teal-500/20">
                                  {ad.badge}
                                </span>
                                {ad.discount && (
                                  <span className="text-[8px] font-bold font-mono text-emerald-400">
                                    {ad.discount}
                                  </span>
                                )}
                              </div>
                              <h5 className="text-[11px] font-bold text-slate-200 truncate mt-0.5">{ad.title}</h5>
                              <p className="text-[9px] text-slate-450 font-medium truncate">{ad.subtitle}</p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteAd(ad.id)}
                            className="p-2 text-rose-500 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 rounded-lg shrink-0 transition-colors"
                            title="Delete Campaign"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const InboxEmailCard: React.FC<{ email: MockEmailLog }> = ({ email }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <div className="bg-slate-900 border border-slate-800/80 rounded-xl overflow-hidden transition-all shadow-sm">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-3.5 text-left flex flex-col gap-1.5 focus:outline-none hover:bg-slate-850/50 transition-colors"
      >
        <div className="flex items-center justify-between w-full">
          <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
            email.type === 'order_status' 
              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' 
              : 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
          }`}>
            {email.type === 'order_status' ? 'Order Update' : 'Marketing Promo'}
          </span>
          <span className="text-[9px] font-mono text-slate-500">
            {new Date(email.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        
        <div className="space-y-0.5">
          <h4 className="text-xs font-bold text-slate-100 truncate pr-4">{email.subject}</h4>
          <p className="text-[10px] text-slate-400 font-medium font-mono">To: {email.recipientEmail}</p>
        </div>
        
        {!isOpen && (
          <p className="text-[10px] text-slate-500 truncate mt-0.5 max-w-full">
            {email.body.replace(/\n/g, ' ')}
          </p>
        )}
      </button>
      
      {isOpen && (
        <div className="px-4 pb-4 pt-1 border-t border-slate-850 bg-slate-950/35">
          <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-900 text-[11px] text-slate-300 whitespace-pre-wrap font-sans leading-relaxed tracking-normal font-medium">
            {email.body}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[8px] font-mono text-slate-600">
            <span>Log ID: {email.id}</span>
            <span>Sent: {new Date(email.sentAt).toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
};
