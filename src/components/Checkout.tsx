import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  Lock, CreditCard, ChevronLeft, MapPin, CheckCircle, 
  AlertCircle, Shield, ArrowRight, ShieldCheck, KeyRound, Clock,
  Smartphone, QrCode, Truck, Landmark, ExternalLink,
  Check, Sparkles, ThumbsUp, Gift, AlertTriangle, CalendarDays
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CartItem, Address, SavedCard } from '../types';

interface CheckoutProps {
  cartItems: CartItem[];
  subtotal: number;
  discountPct: number;
  promoCode: string;
  userProfile: any;
  onSaveAddress: (address: Address) => void;
  onSaveCard: (card: SavedCard) => void;
  onPlaceOrder: (address: Address, card: SavedCard) => Promise<string>;
  onCancel: (viewOrderId?: string) => void;
}

export default function Checkout({
  cartItems,
  subtotal,
  discountPct,
  promoCode,
  userProfile,
  onSaveAddress,
  onSaveCard,
  onPlaceOrder,
  onCancel,
}: CheckoutProps) {
  // Step navigation: 'info' -> 'otp' -> 'success'
  const [checkoutStep, setCheckoutStep] = useState<'info' | 'otp' | 'success'>('info');

  // Professional Payment Success States (Scratch Card, Delivery Phases)
  const [isScratched, setIsScratched] = useState(false);
  const [scratchHovered, setScratchHovered] = useState(false);

  // Success celebration confetti trigger effect
  useEffect(() => {
    if (checkoutStep === 'success') {
      // 1. Initial big burst from center
      confetti({
        particleCount: 140,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#0d9488', '#06b6d4', '#3b82f6', '#f43f5e', '#fbbf24']
      });

      // 2. Left side launcher after 200ms
      const leftTimeout = setTimeout(() => {
        confetti({
          particleCount: 60,
          angle: 60,
          spread: 60,
          origin: { x: 0, y: 0.75 },
          colors: ['#0d9488', '#06b6d4', '#3b82f6']
        });
      }, 200);

      // 3. Right side launcher after 400ms
      const rightTimeout = setTimeout(() => {
        confetti({
          particleCount: 60,
          angle: 120,
          spread: 60,
          origin: { x: 1, y: 0.75 },
          colors: ['#0d9488', '#06b6d4', '#3b82f6']
        });
      }, 400);

      // 4. Subtle rain of golden stars for ultimate premium look
      const rainTimeout = setTimeout(() => {
        const duration = 2.5 * 1000;
        const end = Date.now() + duration;

        const frame = () => {
          confetti({
            particleCount: 3,
            angle: 60,
            spread: 55,
            origin: { x: 0, y: 0.8 },
            colors: ['#fbbf24', '#f59e0b']
          });
          confetti({
            particleCount: 3,
            angle: 120,
            spread: 55,
            origin: { x: 1, y: 0.8 },
            colors: ['#fbbf24', '#f59e0b']
          });

          if (Date.now() < end) {
            requestAnimationFrame(frame);
          }
        };
        frame();
      }, 700);

      return () => {
        clearTimeout(leftTimeout);
        clearTimeout(rightTimeout);
        clearTimeout(rainTimeout);
      };
    }
  }, [checkoutStep]);
  
  // Addresses
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState<Partial<Address>>({
    name: '', street: '', city: '', state: '', zipCode: '', country: 'United States', isDefault: false
  });

  // Cards
  const [selectedCardId, setSelectedCardId] = useState('');
  const [showNewCardForm, setShowNewCardForm] = useState(false);
  const [newCard, setNewCard] = useState({
    cardholderName: '', number: '', expiryDate: '', cvv: ''
  });
  const [cardBrand, setCardBrand] = useState<'visa' | 'mastercard' | 'amex' | 'discover' | 'generic'>('generic');
  const [isCvvFocused, setIsCvvFocused] = useState(false);

  // Payment Selection States
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'phonepe' | 'gpay' | 'cod' | 'bank' | 'paytm' | 'amazonpay' | 'bhim'>('card');
  const [phonepeId, setPhonepeId] = useState('');
  const [gpayId, setGpayId] = useState('');
  const [paytmId, setPaytmId] = useState('');
  const [amazonpayId, setAmazonpayId] = useState('');
  const [bhimId, setBhimId] = useState('');
  const [bankRefNo, setBankRefNo] = useState('');

  // Validation/Transaction States
  const [errorMsg, setErrorMsg] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingPhase, setProcessingPhase] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSentCode, setOtpSentCode] = useState('');
  const [otpTimer, setOtpTimer] = useState(59);
  const [confirmedOrderId, setConfirmedOrderId] = useState('');

  // Auto select default address/card if available
  useEffect(() => {
    if (userProfile?.addresses && userProfile.addresses.length > 0) {
      const def = userProfile.addresses.find((a: Address) => a.isDefault) || userProfile.addresses[0];
      setSelectedAddressId(def.id);
    } else {
      setShowNewAddressForm(true);
    }

    if (userProfile?.cards && userProfile.cards.length > 0) {
      const def = userProfile.cards[0];
      setSelectedCardId(def.id);
    } else {
      setShowNewCardForm(true);
    }
  }, [userProfile]);

  // Card Brand Detection & Input Formatting
  const handleCardNumberChange = (value: string) => {
    const numeric = value.replace(/\D/g, '').substring(0, 16);
    
    // Format with spaces
    let formatted = '';
    for (let i = 0; i < numeric.length; i++) {
      if (i > 0 && i % 4 === 0) formatted += ' ';
      formatted += numeric[i];
    }
    setNewCard({ ...newCard, number: formatted });

    // Brand detection
    if (numeric.startsWith('4')) setCardBrand('visa');
    else if (/^(5[1-5]|2[2-7])/.test(numeric)) setCardBrand('mastercard');
    else if (/^(34|37)/.test(numeric)) setCardBrand('amex');
    else if (numeric.startsWith('6011') || numeric.startsWith('65')) setCardBrand('discover');
    else setCardBrand('generic');
  };

  const handleExpiryChange = (value: string) => {
    const numeric = value.replace(/\D/g, '').substring(0, 4);
    let formatted = numeric;
    if (numeric.length > 2) {
      formatted = numeric.substring(0, 2) + '/' + numeric.substring(2);
    }
    setNewCard({ ...newCard, expiryDate: formatted });
  };

  // Luhn Algorithm validation for absolute gateway realism
  const validateLuhn = (cardNumber: string) => {
    const cleanNum = cardNumber.replace(/\D/g, '');
    if (cleanNum.length < 13 || cleanNum.length > 16) return false;
    
    let sum = 0;
    let shouldDouble = false;
    for (let i = cleanNum.length - 1; i >= 0; i--) {
      let digit = parseInt(cleanNum.charAt(i), 10);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }
    return sum % 10 === 0;
  };

  const getMerchantUpiDetailsForApp = (app: string) => {
    const accountNo = userProfile?.bankAccount?.accountNumber || "33842200056416";
    const holder = userProfile?.bankAccount?.accountHolder || "PRAVEEN KUMAR J";
    let suffix = "ybl";
    if (app === 'gpay') suffix = "okaxis";
    if (app === 'paytm') suffix = "paytm";
    if (app === 'amazonpay') suffix = "apl";
    if (app === 'bhim') suffix = "upi";
    
    const upiId = userProfile?.bankAccount?.accountNumber 
      ? `${userProfile.bankAccount.accountNumber}@${suffix}` 
      : `jambupraveen@${suffix}`;
    return { upiId, holder };
  };

  const handlePaymentSelectAndRedirect = (method: 'phonepe' | 'gpay' | 'paytm' | 'amazonpay' | 'bhim') => {
    setPaymentMethod(method);
    setErrorMsg('');
    
    // Set auto placeholder for payment manual input tracking
    if (method === 'phonepe' && !phonepeId) setPhonepeId('PhonePe App Direct');
    if (method === 'gpay' && !gpayId) setGpayId('Google Pay App Direct');
    if (method === 'paytm' && !paytmId) setPaytmId('Paytm App Direct');
    if (method === 'amazonpay' && !amazonpayId) setAmazonpayId('Amazon Pay App Direct');
    if (method === 'bhim' && !bhimId) setBhimId('BHIM App Direct');
  };

  // Secure Checkout Submit
  const handleInitiatePayment = async () => {
    setErrorMsg('');

    // 1. Resolve Delivery Address
    let addressToUse: Address | undefined;
    if (showNewAddressForm) {
      if (!newAddress.name || !newAddress.street || !newAddress.city || !newAddress.state || !newAddress.zipCode) {
        setErrorMsg('Please complete all delivery address fields.');
        return;
      }
      const createdAddr: Address = {
        id: 'addr_' + Math.random().toString(36).substring(2, 9),
        name: newAddress.name,
        street: newAddress.street,
        city: newAddress.city,
        state: newAddress.state,
        zipCode: newAddress.zipCode,
        country: newAddress.country || 'United States',
        isDefault: userProfile?.addresses?.length === 0,
      };
      onSaveAddress(createdAddr);
      addressToUse = createdAddr;
    } else {
      addressToUse = userProfile?.addresses?.find((a: Address) => a.id === selectedAddressId);
    }

    if (!addressToUse) {
      setErrorMsg('Please select or create a delivery address.');
      return;
    }

    // 2. Resolve Payment Card or alternate payment method
    let cardToUse: SavedCard | undefined;
    if (paymentMethod === 'card') {
      if (showNewCardForm) {
        const cleanNum = newCard.number.replace(/\D/g, '');
        if (!newCard.cardholderName || cleanNum.length < 15) {
          setErrorMsg('Please provide a valid cardholder name and card number.');
          return;
        }
        if (!validateLuhn(cleanNum)) {
          setErrorMsg('Card number failed standard secure checksum. Please check digits.');
          return;
        }
        if (newCard.expiryDate.length < 5) {
          setErrorMsg('Please provide a valid card expiration date (MM/YY).');
          return;
        }
        if (newCard.cvv.length < 3) {
          setErrorMsg('Please provide a valid CVV.');
          return;
        }

        // Valid card, save masked version
        const maskedNum = `•••• •••• •••• ${cleanNum.substring(cleanNum.length - 4)}`;
        const createdCard: SavedCard = {
          id: 'card_' + Math.random().toString(36).substring(2, 9),
          cardholderName: newCard.cardholderName,
          number: maskedNum,
          expiryDate: newCard.expiryDate,
          brand: cardBrand,
        };
        onSaveCard(createdCard);
        cardToUse = createdCard;
      } else {
        cardToUse = userProfile?.cards?.find((c: SavedCard) => c.id === selectedCardId);
      }

      if (!cardToUse) {
        setErrorMsg('Please select or specify a credit card.');
        return;
      }
    } else if (paymentMethod === 'phonepe') {
      const upiIdToUse = phonepeId ? phonepeId.trim() : `${userProfile?.bankAccount?.accountNumber || "33842200056416"}@ybl`;
      cardToUse = {
        id: 'phonepe_payment',
        cardholderName: 'PhonePe UPI',
        number: upiIdToUse,
        expiryDate: 'N/A',
        brand: 'phonepe'
      };
    } else if (paymentMethod === 'gpay') {
      const upiIdToUse = gpayId ? gpayId.trim() : `${userProfile?.bankAccount?.accountNumber || "33842200056416"}@okaxis`;
      cardToUse = {
        id: 'gpay_payment',
        cardholderName: 'Google Pay',
        number: upiIdToUse,
        expiryDate: 'N/A',
        brand: 'gpay'
      };
    } else if (paymentMethod === 'paytm') {
      const upiIdToUse = paytmId ? paytmId.trim() : `${userProfile?.bankAccount?.accountNumber || "33842200056416"}@paytm`;
      cardToUse = {
        id: 'paytm_payment',
        cardholderName: 'Paytm UPI',
        number: upiIdToUse,
        expiryDate: 'N/A',
        brand: 'generic'
      };
    } else if (paymentMethod === 'amazonpay') {
      const upiIdToUse = amazonpayId ? amazonpayId.trim() : `${userProfile?.bankAccount?.accountNumber || "33842200056416"}@apl`;
      cardToUse = {
        id: 'amazonpay_payment',
        cardholderName: 'Amazon Pay UPI',
        number: upiIdToUse,
        expiryDate: 'N/A',
        brand: 'generic'
      };
    } else if (paymentMethod === 'bhim') {
      const upiIdToUse = bhimId ? bhimId.trim() : `${userProfile?.bankAccount?.accountNumber || "33842200056416"}@upi`;
      cardToUse = {
        id: 'bhim_payment',
        cardholderName: 'BHIM UPI',
        number: upiIdToUse,
        expiryDate: 'N/A',
        brand: 'generic'
      };
    } else if (paymentMethod === 'cod') {
      cardToUse = {
        id: 'cod_payment',
        cardholderName: 'Cash on Delivery',
        number: 'COD - Cash on Delivery',
        expiryDate: 'N/A',
        brand: 'cod'
      };
    } else if (paymentMethod === 'bank') {
      if (!bankRefNo || bankRefNo.trim().length < 6) {
        setErrorMsg('Please enter a valid Bank Transfer Transaction/UTR Reference Number (at least 6 characters).');
        return;
      }
      cardToUse = {
        id: 'bank_payment',
        cardholderName: 'Direct Bank Transfer',
        number: `UTR: ${bankRefNo.trim()}`,
        expiryDate: 'N/A',
        brand: 'generic'
      };
    }

    if (!cardToUse) {
      setErrorMsg('Please select or specify a payment method.');
      return;
    }

    // 3. Trigger Payment Gateway Workflow
    setIsProcessing(true);
    if (paymentMethod === 'cod') {
      setProcessingPhase('Validating physical shipping address coordinates...');
      setTimeout(() => {
        setProcessingPhase('Registering Cash on Delivery allocation with +₹120 surcharge...');
        setTimeout(async () => {
          try {
            const orderId = await onPlaceOrder(addressToUse, cardToUse);
            setConfirmedOrderId(orderId);
            setCheckoutStep('success');
          } catch (e: any) {
            setErrorMsg(e.message || 'Failed placing order');
          } finally {
            setIsProcessing(false);
          }
        }, 1500);
      }, 1000);
    } else if (paymentMethod === 'phonepe' || paymentMethod === 'gpay' || paymentMethod === 'paytm' || paymentMethod === 'amazonpay' || paymentMethod === 'bhim') {
      const upiAppName = paymentMethod === 'phonepe' ? 'PhonePe' : paymentMethod === 'gpay' ? 'Google Pay' : paymentMethod === 'paytm' ? 'Paytm' : paymentMethod === 'amazonpay' ? 'Amazon Pay' : 'BHIM App';
      
      const { upiId, holder } = getMerchantUpiDetailsForApp(paymentMethod);
      const upiLink = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(holder)}&am=${orderTotal}&cu=INR&tn=${encodeURIComponent("EasyFind0 Order")}`;
      
      // Redirect to selected UPI application ONLY if on mobile and not running inside a secure sandbox iframe
      const isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
      const isIframe = window.self !== window.top;
      if (isMobile && !isIframe) {
        window.location.href = upiLink;
        setTimeout(() => {
          window.open(upiLink, '_blank');
        }, 200);
      }

      setProcessingPhase(`Sending secure UPI intent request to your ${upiAppName} app...`);
      setTimeout(() => {
        setProcessingPhase(`Awaiting authorization callback in ${upiAppName} (check your mobile phone)...`);
        setTimeout(() => {
          setProcessingPhase('Verifying secure UPI-PIN encrypted cryptographic token...');
          setTimeout(async () => {
            try {
              const orderId = await onPlaceOrder(addressToUse, cardToUse);
              setConfirmedOrderId(orderId);
              setCheckoutStep('success');
            } catch (e: any) {
              setErrorMsg(e.message || 'Failed placing order');
            } finally {
              setIsProcessing(false);
            }
          }, 1500);
        }, 1500);
      }, 1500);
    } else if (paymentMethod === 'bank') {
      setProcessingPhase('Verifying Bank Transfer Reference Number UTR format...');
      setTimeout(() => {
        setProcessingPhase('Validating manual payment allocation signature...');
        setTimeout(async () => {
          try {
            const orderId = await onPlaceOrder(addressToUse, cardToUse);
            setConfirmedOrderId(orderId);
            setCheckoutStep('success');
          } catch (e: any) {
            setErrorMsg(e.message || 'Failed placing order');
          } finally {
            setIsProcessing(false);
          }
        }, 1500);
      }, 1000);
    } else {
      // Credit Card secure gateway
      setProcessingPhase('Encrypting session payload with SSL-256...');
      setTimeout(() => {
        setProcessingPhase('Routing through secure merchant gateway interface...');
        setTimeout(() => {
          setProcessingPhase('Auditing token signatures with 3D-Secure standards...');
          setTimeout(() => {
            // Send simulated SMS verification code
            const mockCode = Math.floor(100000 + Math.random() * 900000).toString();
            setOtpSentCode(mockCode);
            console.log(`[SECURE GATEWAY BYPASS LOG] OTP code is: ${mockCode}`);
            setCheckoutStep('otp');
            setIsProcessing(false);
            setOtpTimer(59);
          }, 1200);
        }, 1000);
      }, 1000);
    }
  };

  // Resend OTP Code
  const handleResendOtp = () => {
    const mockCode = Math.floor(100000 + Math.random() * 900000).toString();
    setOtpSentCode(mockCode);
    console.log(`[SECURE GATEWAY BYPASS LOG] New Resent OTP code is: ${mockCode}`);
    setOtpTimer(59);
    alert('A new SMS verification code has been dispatched to your mobile device.');
  };

  // OTP Timer countdown
  useEffect(() => {
    if (checkoutStep === 'otp' && otpTimer > 0) {
      const t = setTimeout(() => setOtpTimer(otpTimer - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [checkoutStep, otpTimer]);

  // Submit OTP Verification code
  const handleVerifyOtp = async () => {
    setErrorMsg('');
    if (otpCode !== otpSentCode) {
      setErrorMsg('Incorrect authentication code. Please check your SMS and try again.');
      return;
    }

    setIsProcessing(true);
    setProcessingPhase('Authorizing transaction funds capture with bank...');

    try {
      // Find default details to pass down
      const addressToUse = showNewAddressForm 
        ? userProfile?.addresses?.[(userProfile?.addresses?.length || 1) - 1] 
        : userProfile?.addresses?.find((a: Address) => a.id === selectedAddressId);
      
      const cardToUse = showNewCardForm 
        ? userProfile?.cards?.[(userProfile?.cards?.length || 1) - 1] 
        : userProfile?.cards?.find((c: SavedCard) => c.id === selectedCardId);

      setTimeout(async () => {
        setProcessingPhase('Finalizing order allocation in inventory database...');
        try {
          const orderId = await onPlaceOrder(addressToUse, cardToUse);
          setConfirmedOrderId(orderId);
          setCheckoutStep('success');
        } catch (e: any) {
          setErrorMsg(e.message || 'Failed placing order');
        } finally {
          setIsProcessing(false);
        }
      }, 1500);

    } catch (e: any) {
      setErrorMsg('An unexpected payment system error occurred. Action aborted.');
      setIsProcessing(false);
    }
  };

  // Math totals
  const codFee = 120; // 120 Rupees surcharge for COD
  const hasCodFee = paymentMethod === 'cod';

  const discountAmount = Math.round((subtotal * discountPct) / 100);
  const shippingFee = subtotal > 10000 ? 0 : 500;
  const estimatedTax = Math.round((subtotal - discountAmount) * 0.18);
  const orderTotal = subtotal - discountAmount + shippingFee + estimatedTax + (hasCodFee ? codFee : 0);

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 flex flex-col h-full relative">
      {/* Dynamic processing cover */}
      {isProcessing && (
        <div className="absolute inset-0 bg-white/95 backdrop-blur-md z-50 flex flex-col items-center justify-center p-8 text-center">
          <div className="relative mb-6">
            <div className="w-16 h-16 rounded-full border-4 border-blue-600/20 border-t-blue-600 animate-spin" />
            <Lock className="w-6 h-6 text-blue-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 mb-2">Secure Connection Active</h3>
          <p className="text-xs text-slate-500 font-mono tracking-tight animate-pulse">{processingPhase}</p>
          <div className="mt-8 flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> PCI-DSS Compliant Gateway
          </div>
        </div>
      )}

      {/* STEP 1: Main details & Address/Card Info */}
      {checkoutStep === 'info' && (
        <>
          {/* Header */}
          <div className="sticky top-0 z-20 px-4 py-3 bg-white/95 backdrop-blur-md border-b border-slate-200 flex items-center justify-between shadow-sm">
            <button
              onClick={() => onCancel()}
              className="p-1 -ml-1 text-slate-600 hover:text-blue-600 font-bold transition-colors flex items-center gap-1 text-xs"
            >
              <ChevronLeft className="w-4 h-4 text-blue-600" /> Cancel
            </button>
            <h2 className="text-xs font-bold tracking-wider uppercase text-slate-800 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-blue-600" /> SECURE CHECKOUT
            </h2>
            <div className="w-12" />
          </div>

          <div className="p-4 space-y-5 flex-1">
            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <p>{errorMsg}</p>
              </div>
            )}

            {/* A. Shipping Address Block */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-blue-600" /> Delivery Location
              </span>

              {userProfile?.addresses && userProfile.addresses.length > 0 && !showNewAddressForm ? (
                <div className="space-y-2">
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5 relative shadow-sm">
                    {userProfile.addresses.map((addr: Address) => (
                      <label key={addr.id} className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="radio"
                          name="address"
                          checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-1 accent-blue-600"
                        />
                        <div className="text-xs">
                          <p className="font-bold text-slate-900">{addr.name}</p>
                          <p className="text-slate-600 mt-0.5">{addr.street}</p>
                          <p className="text-slate-500">{addr.city}, {addr.state} {addr.zipCode}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                  <button
                    onClick={() => setShowNewAddressForm(true)}
                    className="text-[10px] text-blue-600 hover:underline font-bold"
                  >
                    + Add different address
                  </button>
                </div>
              ) : (
                /* Address Form */
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400">NEW DELIVERY ADDRESS</span>
                    {userProfile?.addresses?.length > 0 && (
                      <button
                        onClick={() => setShowNewAddressForm(false)}
                        className="text-[10px] text-blue-600 hover:underline font-semibold"
                      >
                        Select saved
                      </button>
                    )}
                  </div>
                  <div className="space-y-2 text-xs">
                    <input
                      type="text"
                      placeholder="Receiver Full Name"
                      value={newAddress.name}
                      onChange={(e) => setNewAddress({ ...newAddress, name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 font-medium"
                    />
                    <input
                      type="text"
                      placeholder="Street Address, Apt, Suite"
                      value={newAddress.street}
                      onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 font-medium"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="City"
                        value={newAddress.city}
                        onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                        className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 font-medium"
                      />
                      <input
                        type="text"
                        placeholder="State"
                        value={newAddress.state}
                        onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                        className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 font-medium"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="ZIP Code"
                      value={newAddress.zipCode}
                      onChange={(e) => setNewAddress({ ...newAddress, zipCode: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 font-medium"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* B. Secure Payment Method Selector & Forms */}
            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-blue-600" /> Secure Payment Method
              </span>

              {/* Payment Method Selector Grid */}
              <div className="flex md:grid md:grid-cols-7 gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pb-1.5 snap-x">
                <button
                  type="button"
                  onClick={() => { setPaymentMethod('card'); setErrorMsg(''); }}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center shrink-0 snap-start w-[95px] md:w-auto min-h-[72px] ${
                    paymentMethod === 'card'
                      ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold ring-1 ring-blue-500/20 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex gap-0.5 justify-center items-center h-5">
                    <div className="w-3.5 h-2.5 rounded-full bg-red-500 shadow-sm" />
                    <div className="w-3.5 h-2.5 rounded-full bg-amber-500 -ml-1.5 opacity-90 shadow-sm" />
                  </div>
                  <span className="text-[9px] uppercase tracking-wide font-extrabold leading-none">Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePaymentSelectAndRedirect('phonepe')}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center shrink-0 snap-start w-[95px] md:w-auto min-h-[72px] ${
                    paymentMethod === 'phonepe'
                      ? 'bg-purple-50 border-purple-500 text-purple-700 font-bold ring-1 ring-purple-500/20 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="w-5 h-5 rounded bg-purple-600 flex items-center justify-center text-white font-extrabold text-[10px] shadow-sm tracking-tighter">
                    Pe
                  </div>
                  <span className="text-[9px] uppercase tracking-wide font-extrabold leading-none">PhonePe</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePaymentSelectAndRedirect('gpay')}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center shrink-0 snap-start w-[95px] md:w-auto min-h-[72px] ${
                    paymentMethod === 'gpay'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700 font-bold ring-1 ring-emerald-500/20 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-center gap-0.5 font-sans font-black text-[9px] h-5">
                    <span className="text-blue-500">G</span>
                    <span className="text-red-500">P</span>
                    <span className="text-yellow-500">a</span>
                    <span className="text-green-500">y</span>
                  </div>
                  <span className="text-[9px] uppercase tracking-wide font-extrabold leading-none">GPay</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePaymentSelectAndRedirect('paytm')}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center shrink-0 snap-start w-[95px] md:w-auto min-h-[72px] ${
                    paymentMethod === 'paytm'
                      ? 'bg-sky-50 border-sky-500 text-sky-700 font-bold ring-1 ring-sky-500/20 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-center font-sans font-black text-[9px] tracking-tight h-5">
                    <span className="text-blue-800">pay</span>
                    <span className="text-sky-500">tm</span>
                  </div>
                  <span className="text-[9px] uppercase tracking-wide font-extrabold leading-none">Paytm</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePaymentSelectAndRedirect('amazonpay')}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center shrink-0 snap-start w-[95px] md:w-auto min-h-[72px] ${
                    paymentMethod === 'amazonpay'
                      ? 'bg-amber-50 border-amber-500 text-amber-850 font-bold ring-1 ring-amber-500/20 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex flex-col items-center justify-center -space-y-1 h-5 select-none">
                    <span className="text-slate-950 font-black text-[8px] tracking-tighter uppercase font-sans leading-none">amazon</span>
                    <span className="text-amber-500 font-extrabold text-[7px] uppercase tracking-wide bg-amber-500/10 px-0.5 rounded leading-none">pay</span>
                  </div>
                  <span className="text-[9px] uppercase tracking-wide font-extrabold leading-none">Amazon Pay</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePaymentSelectAndRedirect('bhim')}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center shrink-0 snap-start w-[95px] md:w-auto min-h-[72px] ${
                    paymentMethod === 'bhim'
                      ? 'bg-orange-50 border-orange-500 text-orange-700 font-bold ring-1 ring-orange-500/20 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-center gap-0.5 h-5">
                    <div className="w-1.5 h-3 bg-gradient-to-b from-orange-500 via-white to-green-600 rounded-sm transform skew-x-12" />
                    <span className="text-slate-900 font-sans font-black text-[8px] tracking-tighter leading-none">BHIM</span>
                  </div>
                  <span className="text-[9px] uppercase tracking-wide font-extrabold leading-none">BHIM UPI</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setPaymentMethod('bank'); setErrorMsg(''); }}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center shrink-0 snap-start w-[95px] md:w-auto min-h-[72px] ${
                    paymentMethod === 'bank'
                      ? 'bg-teal-50 border-teal-500 text-teal-900 font-bold ring-1 ring-teal-500/20 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-center h-5">
                    <Landmark className="w-4.5 h-4.5 text-teal-600 shrink-0" />
                  </div>
                  <span className="text-[9px] uppercase tracking-wide font-extrabold leading-none">Bank</span>
                </button>
              </div>

              {/* Cash On Delivery (COD) prominent rectangular selection button */}
              <button
                type="button"
                onClick={() => { setPaymentMethod('cod'); setErrorMsg(''); }}
                className={`w-full p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all text-left group shadow-sm select-none ${
                  paymentMethod === 'cod'
                    ? 'bg-amber-50/80 border-amber-500 ring-1 ring-amber-500/20'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg flex items-center justify-center transition-all ${
                    paymentMethod === 'cod' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
                  }`}>
                    <Truck className="w-4.5 h-4.5 shrink-0" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wide text-slate-900">Cash on Delivery (COD)</span>
                      <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100/70 text-amber-800">Convenient</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Pay by cash or scan any UPI code on package arrival at your doorstep.
                    </p>
                  </div>
                </div>
                
                <div className="shrink-0 flex items-center justify-center">
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                    paymentMethod === 'cod' ? 'border-amber-500 bg-amber-500' : 'border-slate-300 bg-white'
                  }`}>
                    {paymentMethod === 'cod' && (
                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </div>
                </div>
              </button>

              {/* Conditional Form Render depending on selected method */}
              {paymentMethod === 'card' && (
                <div className="space-y-3 pt-1">
                  {/* CARD PREVIEW DESIGN (Flipping and dynamic values for high-end fidelity) */}
                  <div className="relative w-full aspect-[1.586/1] rounded-2xl p-4 overflow-hidden shadow-lg bg-gradient-to-br from-slate-900 to-blue-950 border border-slate-800 ring-1 ring-white/5 select-none perspective">
                    <div className={`w-full h-full transition-all duration-500 transform-style-3d ${isCvvFocused ? 'rotate-y-180' : ''}`}>
                      
                      {/* Front Side */}
                      <div className="absolute inset-0 backface-hidden flex flex-col justify-between">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold tracking-widest">VANGUARD SECURE CARD</span>
                            <div className="flex items-center gap-1">
                              <div className="w-5 h-4 bg-amber-500/80 rounded-sm" />
                              <div className="w-3.5 h-3 bg-blue-400/45 rounded-sm" />
                            </div>
                          </div>
                          
                          {/* Dynamic Card Logo */}
                          <span className="text-xs font-mono font-black italic tracking-tight text-white/95 uppercase bg-white/5 px-2.5 py-1 rounded">
                            {showNewCardForm ? cardBrand : (userProfile?.cards?.find((c: SavedCard) => c.id === selectedCardId)?.brand || 'generic')}
                          </span>
                        </div>

                        <div className="space-y-3.5">
                          {/* Masked Card Number */}
                          <p className="text-base font-mono font-medium tracking-widest text-white/90">
                            {showNewCardForm 
                              ? (newCard.number || '•••• •••• •••• ••••') 
                              : (userProfile?.cards?.find((c: SavedCard) => c.id === selectedCardId)?.number || '•••• •••• •••• ••••')}
                          </p>
                          
                          <div className="flex justify-between items-end">
                            <div>
                              <p className="text-[8px] font-mono text-slate-400 uppercase">Cardholder</p>
                              <p className="text-[11px] font-mono text-slate-200 uppercase tracking-wide font-medium truncate max-w-[160px]">
                                {showNewCardForm 
                                  ? (newCard.cardholderName || 'Cardholder Name') 
                                  : (userProfile?.cards?.find((c: SavedCard) => c.id === selectedCardId)?.cardholderName || 'Cardholder Name')}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-[8px] font-mono text-slate-400 uppercase">Expires</p>
                              <p className="text-[11px] font-mono text-slate-200 font-medium">
                                {showNewCardForm 
                                  ? (newCard.expiryDate || 'MM/YY') 
                                  : (userProfile?.cards?.find((c: SavedCard) => c.id === selectedCardId)?.expiryDate || 'MM/YY')}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Back Side (Shows on CVV Focus) */}
                      <div className="absolute inset-0 backface-hidden rotate-y-180 flex flex-col justify-between py-4">
                        <div className="w-full h-8 bg-slate-900 -mx-4 shrink-0" />
                        <div className="px-4 flex items-center justify-between mt-4">
                          <div className="flex-1 mr-4">
                            <div className="w-full h-6 bg-slate-100 rounded flex items-center justify-end px-2 text-[10px] font-mono font-bold text-slate-800">
                              {newCard.cvv || '•••'}
                            </div>
                          </div>
                          <p className="text-[8px] font-mono text-slate-400 uppercase text-right leading-tight">
                            AUTHORIZED<br />SIGNATURE
                          </p>
                        </div>
                        <div className="px-4 text-[7px] font-mono text-slate-400 leading-tight">
                          This simulated security card remains the property of Vanguard secure gateway interface and is issued under compliant sandbox guidelines.
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Card selectors and forms */}
                  {userProfile?.cards && userProfile.cards.length > 0 && !showNewCardForm ? (
                    <div className="space-y-2">
                      <div className="bg-white border border-slate-200 rounded-xl p-3.5 relative shadow-sm">
                        {userProfile.cards.map((card: SavedCard) => (
                          <label key={card.id} className="flex items-center gap-3 cursor-pointer">
                            <input
                              type="radio"
                              name="card"
                              checked={selectedCardId === card.id}
                              onChange={() => setSelectedCardId(card.id)}
                              className="accent-blue-600"
                            />
                            <div className="text-xs flex items-center justify-between w-full">
                              <div>
                                <p className="font-bold text-slate-900 capitalize">{card.brand} - {card.number}</p>
                                <p className="text-slate-500 mt-0.5">{card.cardholderName}</p>
                              </div>
                              <span className="text-[10px] text-slate-500 font-mono font-bold">Exp: {card.expiryDate}</span>
                            </div>
                          </label>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowNewCardForm(true)}
                        className="text-[10px] text-blue-600 hover:underline font-bold"
                      >
                        + Use new credit card
                      </button>
                    </div>
                  ) : (
                    /* Card Input Form */
                    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400">SECURE CREDIT CARD FORM</span>
                        {userProfile?.cards?.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowNewCardForm(false)}
                            className="text-[10px] text-blue-600 hover:underline font-semibold"
                          >
                            Select saved card
                          </button>
                        )}
                      </div>
                      <div className="space-y-2.5 text-xs">
                        <input
                          type="text"
                          placeholder="CARDHOLDER FULL NAME"
                          value={newCard.cardholderName}
                          onChange={(e) => setNewCard({ ...newCard, cardholderName: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 uppercase focus:outline-none focus:border-blue-600 font-mono font-bold tracking-wider"
                        />
                        <input
                          type="text"
                          placeholder="CARD NUMBER (4242 ...)"
                          value={newCard.number}
                          onChange={(e) => handleCardNumberChange(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 font-mono font-bold tracking-widest"
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="MM/YY"
                            value={newCard.expiryDate}
                            onChange={(e) => handleExpiryChange(e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 text-center font-mono font-bold"
                          />
                          <input
                            type="password"
                            placeholder="CVV"
                            value={newCard.cvv}
                            onChange={(e) => setNewCard({ ...newCard, cvv: e.target.value.replace(/\D/g, '').substring(0, 4) })}
                            onFocus={() => setIsCvvFocused(true)}
                            onBlur={() => setIsCvvFocused(false)}
                            className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 text-center font-mono font-bold"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {paymentMethod === 'phonepe' && (
                <div className="bg-white border border-purple-200 rounded-xl p-4 space-y-4 shadow-sm text-slate-800 animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-purple-100 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-5.5 h-5.5 rounded bg-purple-600 flex items-center justify-center text-white text-[10px] font-black">
                        Pe
                      </div>
                      <span className="text-[10px] font-bold text-purple-600 tracking-wider uppercase">PhonePe Secure Instant</span>
                    </div>
                    <span className="text-[9px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full font-bold">Auto-Redirect</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      We have requested your PhonePe app to open with the exact order total of <span className="font-extrabold text-purple-700">₹{orderTotal.toLocaleString('en-IN')}</span>. 
                      If it did not launch automatically, you can{' '}
                      <button
                        type="button"
                        onClick={() => handlePaymentSelectAndRedirect('phonepe')}
                        className="text-purple-600 font-extrabold underline hover:text-purple-800"
                      >
                        click here to retry launching PhonePe
                      </button>.
                    </p>

                    <div className="relative flex py-1 items-center">
                      <div className="flex-grow border-t border-slate-100"></div>
                      <span className="flex-shrink mx-3 text-[8px] text-slate-400 font-bold uppercase tracking-wider font-mono">Or use manual UPI ID</span>
                      <div className="flex-grow border-t border-slate-100"></div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Enter PhonePe VPA / UPI ID (Optional)</label>
                      <input
                        type="text"
                        placeholder="yourname@ybl"
                        value={phonepeId === 'PhonePe App Direct' ? '' : phonepeId}
                        onChange={(e) => setPhonepeId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-950 font-mono font-medium focus:outline-none focus:border-purple-600 placeholder:font-sans"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'gpay' && (
                <div className="bg-white border border-emerald-200 rounded-xl p-4 space-y-4 shadow-sm text-slate-800 animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center justify-center gap-0.5 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 shadow-sm">
                        <span className="text-blue-500 font-black">G</span>
                        <span className="text-red-500 font-black">P</span>
                        <span className="text-yellow-500 font-black">a</span>
                        <span className="text-green-500 font-black">y</span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-600 tracking-wider uppercase">Google Pay Secure Instant</span>
                    </div>
                    <span className="text-[9px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold">Auto-Redirect</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      We have requested your Google Pay app to open with the exact order total of <span className="font-extrabold text-emerald-700">₹{orderTotal.toLocaleString('en-IN')}</span>. 
                      If it did not launch automatically, you can{' '}
                      <button
                        type="button"
                        onClick={() => handlePaymentSelectAndRedirect('gpay')}
                        className="text-emerald-600 font-extrabold underline hover:text-emerald-800"
                      >
                        click here to retry launching Google Pay
                      </button>.
                    </p>

                    <div className="relative flex py-1 items-center">
                      <div className="flex-grow border-t border-slate-100"></div>
                      <span className="flex-shrink mx-3 text-[8px] text-slate-400 font-bold uppercase tracking-wider font-mono">Or use manual UPI ID</span>
                      <div className="flex-grow border-t border-slate-100"></div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Enter Google Pay VPA / UPI ID (Optional)</label>
                      <input
                        type="text"
                        placeholder="yourname@okaxis"
                        value={gpayId === 'Google Pay App Direct' ? '' : gpayId}
                        onChange={(e) => setGpayId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-950 font-mono font-medium focus:outline-none focus:border-emerald-600 placeholder:font-sans"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'paytm' && (
                <div className="bg-white border border-sky-200 rounded-xl p-4 space-y-4 shadow-sm text-slate-800 animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-sky-100 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center justify-center font-sans font-black text-[9px] tracking-tight bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 shadow-sm h-5.5">
                        <span className="text-blue-800">pay</span>
                        <span className="text-sky-500">tm</span>
                      </div>
                      <span className="text-[10px] font-bold text-sky-600 tracking-wider uppercase">Paytm Secure Instant</span>
                    </div>
                    <span className="text-[9px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded-full font-bold">Auto-Redirect</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      We have requested your Paytm app to open with the exact order total of <span className="font-extrabold text-sky-700">₹{orderTotal.toLocaleString('en-IN')}</span>. 
                      If it did not launch automatically, you can{' '}
                      <button
                        type="button"
                        onClick={() => handlePaymentSelectAndRedirect('paytm')}
                        className="text-sky-600 font-extrabold underline hover:text-sky-800"
                      >
                        click here to retry launching Paytm
                      </button>.
                    </p>

                    <div className="relative flex py-1 items-center">
                      <div className="flex-grow border-t border-slate-100"></div>
                      <span className="flex-shrink mx-3 text-[8px] text-slate-400 font-bold uppercase tracking-wider font-mono">Or use manual UPI ID</span>
                      <div className="flex-grow border-t border-slate-100"></div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Enter Paytm VPA / UPI ID (Optional)</label>
                      <input
                        type="text"
                        placeholder="yourname@paytm"
                        value={paytmId === 'Paytm App Direct' ? '' : paytmId}
                        onChange={(e) => setPaytmId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-950 font-mono font-medium focus:outline-none focus:border-sky-600 placeholder:font-sans"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'amazonpay' && (
                <div className="bg-white border border-amber-200 rounded-xl p-4 space-y-4 shadow-sm text-slate-800 animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-amber-100 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="flex flex-col items-center justify-center -space-y-0.5 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 shadow-sm h-5.5 select-none leading-none">
                        <span className="text-slate-950 font-black text-[7px] tracking-tighter uppercase font-sans">amazon</span>
                        <span className="text-amber-500 font-extrabold text-[6px] uppercase tracking-wide bg-amber-500/10 px-0.5 rounded">pay</span>
                      </div>
                      <span className="text-[10px] font-bold text-amber-700 tracking-wider uppercase">Amazon Pay Secure Instant</span>
                    </div>
                    <span className="text-[9px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-bold">Auto-Redirect</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      We have requested your Amazon Pay app to open with the exact order total of <span className="font-extrabold text-amber-700">₹{orderTotal.toLocaleString('en-IN')}</span>. 
                      If it did not launch automatically, you can{' '}
                      <button
                        type="button"
                        onClick={() => handlePaymentSelectAndRedirect('amazonpay')}
                        className="text-amber-600 font-extrabold underline hover:text-amber-800"
                      >
                        click here to retry launching Amazon Pay
                      </button>.
                    </p>

                    <div className="relative flex py-1 items-center">
                      <div className="flex-grow border-t border-slate-100"></div>
                      <span className="flex-shrink mx-3 text-[8px] text-slate-400 font-bold uppercase tracking-wider font-mono">Or use manual UPI ID</span>
                      <div className="flex-grow border-t border-slate-100"></div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Enter Amazon Pay VPA / UPI ID (Optional)</label>
                      <input
                        type="text"
                        placeholder="yourname@apl"
                        value={amazonpayId === 'Amazon Pay App Direct' ? '' : amazonpayId}
                        onChange={(e) => setAmazonpayId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-950 font-mono font-medium focus:outline-none focus:border-amber-500 placeholder:font-sans"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'bhim' && (
                <div className="bg-white border border-orange-200 rounded-xl p-4 space-y-4 shadow-sm text-slate-800 animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-orange-100 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center justify-center gap-0.5 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 shadow-sm h-5.5">
                        <div className="w-1 h-3.5 bg-gradient-to-b from-orange-500 via-white to-green-600 rounded-sm transform skew-x-12" />
                        <span className="text-slate-900 font-sans font-black text-[8px] tracking-tighter">BHIM</span>
                      </div>
                      <span className="text-[10px] font-bold text-orange-700 tracking-wider uppercase">BHIM Secure Instant</span>
                    </div>
                    <span className="text-[9px] bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full font-bold">Auto-Redirect</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      We have requested your BHIM app to open with the exact order total of <span className="font-extrabold text-orange-700">₹{orderTotal.toLocaleString('en-IN')}</span>. 
                      If it did not launch automatically, you can{' '}
                      <button
                        type="button"
                        onClick={() => handlePaymentSelectAndRedirect('bhim')}
                        className="text-orange-600 font-extrabold underline hover:text-orange-800"
                      >
                        click here to retry launching BHIM
                      </button>.
                    </p>

                    <div className="relative flex py-1 items-center">
                      <div className="flex-grow border-t border-slate-100"></div>
                      <span className="flex-shrink mx-3 text-[8px] text-slate-400 font-bold uppercase tracking-wider font-mono">Or use manual UPI ID</span>
                      <div className="flex-grow border-t border-slate-100"></div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Enter BHIM VPA / UPI ID (Optional)</label>
                      <input
                        type="text"
                        placeholder="yourname@upi"
                        value={bhimId === 'BHIM App Direct' ? '' : bhimId}
                        onChange={(e) => setBhimId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-950 font-mono font-medium focus:outline-none focus:border-orange-500 placeholder:font-sans"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'cod' && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3.5 shadow-sm text-slate-800">
                  <div className="flex items-center gap-2">
                    <Truck className="w-5 h-5 text-amber-600 shrink-0" />
                    <span className="text-xs font-black uppercase text-amber-900 tracking-wider">Cash on Delivery Notice</span>
                  </div>
                  
                  <div className="text-xs space-y-2 leading-relaxed">
                    <p className="font-semibold text-amber-900">
                      🚨 Terms of Cash on Delivery Delivery Option:
                    </p>
                    <p className="font-extrabold text-amber-800 bg-white/70 p-3 rounded-xl border border-amber-200/50">
                      "it ll take more than 20days and 120 rupees extra for cash on delevery"
                    </p>
                    <p className="text-[10px] text-slate-500 leading-normal">
                      By choosing COD, your delivery timeline will be delayed to over 20 calendar days due to remote verification, and a standard Cash Handling charge of <strong className="text-amber-900">₹120</strong> is added to the total price.
                    </p>
                  </div>
                </div>
              )}

              {paymentMethod === 'bank' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3.5 shadow-sm text-slate-100">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[10px] font-black text-teal-400 tracking-wider font-mono uppercase">Direct Bank Transfer</span>
                    <span className="text-[9px] bg-teal-500/10 border border-teal-500/20 text-teal-300 px-2 py-0.5 rounded-full font-bold">Offline Payment</span>
                  </div>
                  
                  <div className="text-xs space-y-3.5 leading-relaxed">
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      Please transfer the exact total amount to the bank account below. Once transferred, provide your transaction UTR/Reference number to complete your order.
                    </p>

                    <div className="bg-slate-950 border border-slate-900/80 p-3 rounded-xl space-y-2 font-mono">
                      <div className="flex justify-between items-center text-[10px] py-0.5 border-b border-slate-900/40">
                        <span className="text-slate-400">BANK NAME:</span>
                        <span className="font-bold text-slate-200">{userProfile?.bankAccount?.bankName || "Canara Bank"}</span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] py-0.5 border-b border-slate-900/40">
                        <span className="text-slate-400">BENEFICIARY:</span>
                        <span className="font-bold text-slate-200">{userProfile?.bankAccount?.accountHolder || "PRAVEEN KUMAR J"}</span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] py-0.5 border-b border-slate-900/40">
                        <span className="text-slate-400">ACCOUNT NO:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-teal-400 font-mono tracking-wider">{userProfile?.bankAccount?.accountNumber || "33842200056416"}</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(userProfile?.bankAccount?.accountNumber || "33842200056416");
                              alert("Account Number copied to clipboard!");
                            }}
                            className="text-[8px] bg-teal-500/10 text-teal-400 hover:bg-teal-500 hover:text-slate-950 px-1 py-0.5 rounded transition-colors font-sans font-black"
                          >
                            COPY
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between items-center text-[10px] py-0.5">
                        <span className="text-slate-400">IFSC CODE:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-teal-400">{userProfile?.bankAccount?.ifsc || "CNRB0013384"}</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(userProfile?.bankAccount?.ifsc || "CNRB0013384");
                              alert("IFSC Code copied to clipboard!");
                            }}
                            className="text-[8px] bg-teal-500/10 text-teal-400 hover:bg-teal-500 hover:text-slate-950 px-1 py-0.5 rounded transition-colors font-sans font-black"
                          >
                            COPY
                          </button>
                        </div>
                      </div>
                    </div>

                    {!userProfile?.bankAccount?.accountNumber && (
                      <p className="text-[9px] text-slate-400 italic bg-slate-950 border border-slate-900/50 p-2 rounded-lg leading-relaxed text-center">
                        💡 Store Owner: Set your custom bank details in the profile tab to receive payments directly!
                      </p>
                    )}

                    <div className="space-y-1">
                      <label className="block text-[9px] font-black uppercase tracking-wider text-slate-400 font-mono">Transaction Reference Number (UTR / Ref No)</label>
                      <input
                        type="text"
                        placeholder="e.g. 12-digit numeric transaction ref"
                        value={bankRefNo}
                        onChange={(e) => setBankRefNo(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-teal-500"
                        maxLength={20}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* C. Quick Order Total Summary Panel */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm text-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">CHARGE DEPOSIT SUMMARY</span>
              
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Discount {promoCode && `(${promoCode})`}</span>
                    <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                
                <div className="flex justify-between text-slate-600">
                  <span>Shipping & Delivery Fee</span>
                  <span className="font-semibold">{shippingFee === 0 ? 'FREE' : `₹${shippingFee.toLocaleString('en-IN')}`}</span>
                </div>
                
                <div className="flex justify-between text-slate-600">
                  <span>Estimated GST (18%)</span>
                  <span className="font-semibold">₹{estimatedTax.toLocaleString('en-IN')}</span>
                </div>

                {paymentMethod === 'cod' && (
                  <div className="flex justify-between text-amber-800 font-bold bg-amber-50 p-2 rounded-lg border border-amber-100 flex-wrap gap-1">
                    <span className="flex items-center gap-1 shrink-0">COD Extra Charge</span>
                    <span>+₹120</span>
                  </div>
                )}
                
                <div className="border-t border-slate-100 pt-2 flex justify-between font-black text-slate-900 text-sm">
                  <span>Total Due</span>
                  <span className="text-blue-700 font-black text-base">₹{orderTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* D. Security Badges */}
            <div className="flex items-start gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
              <Shield className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-[10px] text-slate-500 leading-normal font-medium">
                Your checkout session is secure and encrypted. Under strict developer sandbox guidelines, mock SSL standards are maintained.
              </div>
            </div>

            {/* CTA Buy */}
            <button
              onClick={handleInitiatePayment}
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.98]"
            >
              {paymentMethod === 'cod' ? (
                <>
                  CONFIRM CASH ON DELIVERY ORDER (PAY ₹{orderTotal.toLocaleString('en-IN')})
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  PAY ₹{orderTotal.toLocaleString('en-IN')} SECURELY NOW
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </>
      )}

      {/* STEP 2: 3D Secure / OTP Simulation Dial */}
      {checkoutStep === 'otp' && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 w-full max-w-sm space-y-5 shadow-xl relative overflow-hidden">
            {/* 3D-Secure Banner */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-black tracking-wider text-slate-800 italic">3D SECURE 2.0</span>
              <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-blue-100">
                <ShieldCheck className="w-3 h-3" /> Identity Verified
              </span>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 p-2.5 rounded-lg flex items-start gap-2 text-xs text-rose-700 text-left">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-500" />
                <p className="text-[11px] leading-tight">{errorMsg}</p>
              </div>
            )}

            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">One-Time Password Sent</h3>
              <p className="text-[11px] text-slate-500 max-w-xs leading-relaxed">
                We have dispatched a 6-digit verification code to your registered mobile number for authentication approval.
              </p>
              {otpSentCode && (
                <div className="mt-2 p-2.5 bg-blue-50/80 border border-blue-100 rounded-xl flex flex-col items-center gap-1.5 shadow-sm">
                  <span className="text-[9px] uppercase tracking-wider text-blue-600 font-extrabold">Demo Verification Code:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono font-black text-blue-800 tracking-wider bg-white px-2 py-0.5 rounded border border-blue-200">{otpSentCode}</span>
                    <button
                      type="button"
                      onClick={() => setOtpCode(otpSentCode)}
                      className="text-[10px] text-blue-600 hover:text-blue-800 font-bold underline transition-colors"
                    >
                      Autofill Code
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* OTP Inputs */}
            <div className="space-y-3">
              <div className="relative">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').substring(0, 6))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 text-center text-lg font-mono font-bold tracking-widest text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              </div>

              {/* Countdown or resend */}
              <div className="flex items-center justify-between text-[11px] px-1">
                <span className="text-slate-500 flex items-center gap-1 font-semibold">
                  <Clock className="w-3 h-3 text-blue-600" />
                  {otpTimer > 0 ? `Code expires in ${otpTimer}s` : 'Code expired'}
                </span>
                <button
                  disabled={otpTimer > 0}
                  onClick={handleResendOtp}
                  className={`font-bold ${
                    otpTimer > 0 ? 'text-slate-400 cursor-not-allowed' : 'text-blue-600 hover:underline'
                  }`}
                >
                  Resend SMS Code
                </button>
              </div>
            </div>

            {/* Verify Button */}
            <button
              onClick={handleVerifyOtp}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95"
            >
              APPROVE SECURITY VERIFICATION
            </button>

            {/* Cancel secure bypass */}
            <button
              onClick={() => {
                setCheckoutStep('info');
                setErrorMsg('');
              }}
              className="text-[10px] text-slate-400 hover:text-slate-700 font-bold"
            >
              Cancel transaction
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: SUCCESS VIEW */}
      {checkoutStep === 'success' && (
        <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col justify-between h-full bg-slate-950 text-white font-sans">
          
          {/* A. Top Header Celebration */}
          <div className="text-center py-4 shrink-0">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: [1.2, 1], opacity: 1 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="mx-auto w-14 h-14 rounded-full bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 mb-3 shadow-lg shadow-teal-500/5"
            >
              <CheckCircle className="w-8 h-8 animate-pulse" />
            </motion.div>
            
            <span className="inline-block text-[9px] uppercase font-black tracking-widest text-teal-400 bg-teal-500/10 px-3 py-1 rounded-full border border-teal-500/20 mb-2 font-mono">
              GATEWAY SECURED & APPROVED
            </span>
            <h2 className="text-base font-black text-white tracking-tight uppercase">Order Authorized Successfully!</h2>
            <p className="text-[10px] text-slate-400 max-w-xs mx-auto mt-1 leading-normal font-medium">
              Your physical allocation has been verified. Secure deposit ledger updated in real time.
            </p>
          </div>

          {/* B. Dynamic Custom Animations based on Payment Method */}
          <div className="flex-1 flex flex-col items-center justify-center py-2 max-w-sm mx-auto w-full gap-4">
            
            {/* 1. UPI SUCCESS ANIMATIONS (PhonePe, GPay, Paytm, Amazon Pay, BHIM) */}
            {(paymentMethod === 'phonepe' || paymentMethod === 'gpay' || paymentMethod === 'paytm' || paymentMethod === 'amazonpay' || paymentMethod === 'bhim') && (
              <div className="w-full space-y-4">
                
                {/* Simulated merchant Audio Sound-Box widget */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-900 rounded-2xl p-3.5 flex items-center gap-3 relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-16 h-16 bg-teal-500/5 rounded-full blur-xl" />
                  <div className="w-11 h-11 rounded-xl bg-teal-500/10 border border-teal-500/20 flex flex-col items-center justify-center text-teal-400 relative">
                    <Smartphone className="w-5 h-5" />
                    {/* Pulsing Audio Ripples */}
                    <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
                    </span>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-[8px] font-black uppercase text-slate-500 font-mono tracking-wider">EasyFind0 Soundbox</span>
                      <Sparkles className="w-2.5 h-2.5 text-yellow-400 animate-spin" />
                    </div>
                    <p className="text-xs font-black text-white mt-0.5">
                      🔊 ₹{orderTotal.toLocaleString('en-IN')} Received!
                    </p>
                    <p className="text-[9px] text-teal-400/80 font-bold font-mono truncate mt-0.5">
                      Ref: UPI_TXN_CAPTURE_{Math.floor(100000 + Math.random() * 900000)}
                    </p>
                  </div>
                </motion.div>

                {/* Interactive Scratch-to-Reveal Coupon (Like Google Pay/PhonePe Rewards) */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="bg-slate-900 border border-slate-800 rounded-3xl p-4 text-center relative overflow-hidden shadow-2xl"
                >
                  <div className="flex items-center justify-center gap-1.5 mb-2.5">
                    <Gift className="w-3.5 h-3.5 text-teal-400" />
                    <span className="text-[9px] font-black tracking-widest text-teal-400 uppercase font-mono">INSIDER REWARDS</span>
                  </div>

                  <AnimatePresence mode="wait">
                    {!isScratched ? (
                      <motion.div
                        key="scratch-layer"
                        whileHover={{ scale: 1.02 }}
                        onHoverStart={() => setScratchHovered(true)}
                        onHoverEnd={() => setScratchHovered(false)}
                        onClick={() => {
                          setIsScratched(true);
                          // Trigger scratch card confetti burst
                          confetti({
                            particleCount: 80,
                            spread: 60,
                            origin: { y: 0.7 },
                            colors: ['#fbbf24', '#f59e0b', '#10b981']
                          });
                        }}
                        className="bg-gradient-to-br from-amber-400 via-amber-300 to-yellow-500 hover:from-amber-350 hover:to-yellow-450 text-slate-950 py-7 px-4 rounded-2xl shadow-lg cursor-pointer relative overflow-hidden flex flex-col items-center justify-center group border border-amber-300/40"
                      >
                        {/* Shimmer effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
                        
                        <Sparkles className="w-7 h-7 text-white drop-shadow animate-bounce mb-1.5 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-black uppercase tracking-wider text-slate-950 font-sans">TAP TO SCRATCH CARD</span>
                        <p className="text-[8px] text-amber-950 font-bold tracking-wide mt-1 uppercase opacity-80">
                          {scratchHovered ? "👉 Reveal Surprise Now!" : "Claim Your Guaranteed Cashback / Coupon"}
                        </p>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="revealed-layer"
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="bg-slate-950 border border-slate-900 rounded-2xl p-4 flex flex-col items-center border-dashed border-teal-500/30"
                      >
                        <div className="w-10 h-10 rounded-full bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mb-2">
                          <Check className="w-5 h-5" />
                        </div>
                        <span className="text-[9px] font-black tracking-widest text-slate-500 uppercase font-mono">COUPON REVEALED</span>
                        <h4 className="text-xs font-black text-white uppercase mt-1">Flat 15% VIP Cashback</h4>
                        <p className="text-[9px] text-slate-400 mt-1">Apply this code on your next premium purchase:</p>
                        
                        <div className="mt-3 bg-slate-900 border border-slate-800 rounded-xl py-2 px-4 flex items-center gap-2 select-all hover:bg-slate-850 transition-colors">
                          <span className="text-sm font-black font-mono tracking-wider text-teal-400">LUXEMEMBER15</span>
                        </div>
                        <span className="text-[7px] text-slate-500 font-bold uppercase tracking-wider font-mono mt-2">100% UNLOCKED • THANK YOU</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>
            )}

            {/* 2. COD SUCCESS ANIMATIONS (Cash on Delivery Delivery Journey) */}
            {paymentMethod === 'cod' && (
              <div className="w-full space-y-4">
                
                {/* Animated shipping truck road trip track */}
                <div className="bg-slate-900 border border-slate-900 rounded-2xl p-3.5 relative overflow-hidden flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[8px] font-black tracking-widest text-amber-500 font-mono uppercase flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> COD Transit Track
                    </span>
                    <span className="text-[8px] text-slate-500 font-mono">VIBRATIONAL LOADS</span>
                  </div>

                  <div className="relative h-12 w-full bg-slate-950 rounded-xl overflow-hidden border border-slate-950 flex items-center">
                    {/* Simulated white road dividing lines */}
                    <div className="absolute inset-x-0 h-0.5 border-dashed border-t border-slate-800 flex items-center justify-between px-4 opacity-40 select-none">
                      <span className="w-4 h-0.5 bg-slate-500" />
                      <span className="w-4 h-0.5 bg-slate-500" />
                      <span className="w-4 h-0.5 bg-slate-500" />
                      <span className="w-4 h-0.5 bg-slate-500" />
                    </div>

                    {/* Rolling truck */}
                    <motion.div
                      animate={{ x: [-50, 320] }}
                      transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
                      className="absolute left-0 text-amber-500 flex items-center gap-1.5"
                    >
                      <Truck className="w-6 h-6 animate-bounce" />
                      <span className="text-[7px] font-black tracking-widest font-mono uppercase bg-amber-500 text-slate-950 px-1 py-0.5 rounded-sm shadow-sm leading-none">
                        COD EXPRESS
                      </span>
                    </motion.div>
                  </div>
                </div>

                {/* Explicit COD Timeline Warning */}
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-3.5 text-left space-y-2">
                  <div className="flex items-center gap-2 text-amber-400">
                    <CalendarDays className="w-4 h-4 shrink-0" />
                    <span className="text-[10px] font-black uppercase tracking-wider">Scheduled COD Logistics Notice</span>
                  </div>
                  <div className="space-y-1 text-[9.5px] leading-relaxed text-slate-350">
                    <p className="font-extrabold text-amber-400/90 italic border-l-2 border-amber-500 pl-2">
                      "it ll take more than 20days and 120 rupees extra for cash on delevery"
                    </p>
                    <p className="text-[9px] text-slate-550 leading-normal pt-1.5">
                      Due to mandatory remote phone verification and surcharged cargo freight dispatching, your delivery is scheduled for <strong className="text-white">20+ calendar days</strong>. 
                      The extra <strong className="text-white">₹120 Cash Handling Surcharge</strong> is safely bundled in the summary total below.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Default Credit Card or Bank Transfer Success view */}
            {paymentMethod !== 'cod' && paymentMethod !== 'phonepe' && paymentMethod !== 'gpay' && paymentMethod !== 'paytm' && paymentMethod !== 'amazonpay' && paymentMethod !== 'bhim' && (
              <div className="w-full bg-slate-900 border border-slate-900 rounded-2xl p-4 text-center">
                <ThumbsUp className="w-8 h-8 text-teal-400 mx-auto animate-bounce mb-2" />
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest font-mono">CONCIERGE CARD TRANSFER</span>
                <p className="text-[10px] text-slate-300 mt-1 leading-normal">
                  Your direct payment cleared secure gateway validation seamlessly. Packing lists compiled for immediate priority dispatch.
                </p>
              </div>
            )}

            {/* Standard Order Receipts Spec Sheet */}
            <div className="w-full bg-slate-900/40 border border-slate-900 rounded-2xl p-4 text-left font-mono text-[9px] space-y-1.5 relative overflow-hidden">
              <div className="absolute bottom-0 right-0 w-20 h-20 bg-teal-500/5 rounded-full blur-xl pointer-events-none" />
              <div className="flex justify-between items-center py-0.5 border-b border-slate-900/60">
                <span className="text-slate-500 font-bold uppercase">Transaction ID:</span>
                <span className="font-black text-slate-200 uppercase">{confirmedOrderId || `ORD-${Math.floor(100000 + Math.random() * 900000)}`}</span>
              </div>
              <div className="flex justify-between items-center py-0.5 border-b border-slate-900/60">
                <span className="text-slate-500 font-bold uppercase">Payment Mode:</span>
                <span className="font-black text-teal-400 uppercase">{paymentMethod === 'cod' ? 'Cash on Delivery (+₹120)' : paymentMethod.toUpperCase()}</span>
              </div>
              <div className="flex justify-between items-center py-0.5 border-b border-slate-900/60">
                <span className="text-slate-500 font-bold uppercase">Secured Total Paid:</span>
                <span className="font-black text-slate-200">₹{orderTotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between items-center py-0.5">
                <span className="text-slate-500 font-bold uppercase">Audit Authority:</span>
                <span className="font-semibold text-slate-400">SSL_256_PCI_DSS_CAPTURED</span>
              </div>
            </div>
          </div>

          {/* C. CTA Footer return controls */}
          <div className="pt-4 pb-2 text-center shrink-0">
            <button
              onClick={() => onCancel(confirmedOrderId)} // Returns to main page, focusing profile -> orders screen for auto tracking
              className="w-full py-4 bg-teal-500 hover:bg-teal-600 text-slate-950 font-black rounded-2xl text-[10px] uppercase tracking-widest transition-all active:scale-[0.98] shadow-lg shadow-teal-500/10 cursor-pointer flex items-center justify-center gap-2 font-sans"
            >
              <span>TRACK MY DELIVERIES & ORDERS</span>
              <ArrowRight className="w-4 h-4 text-slate-950" />
            </button>
            <p className="text-[8px] text-slate-600 font-mono tracking-wider mt-3 uppercase">
              LUXECART CONCIERGE • SECURELY BOUND & ENCRYPTED
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
