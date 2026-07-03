import React, { useState } from 'react';
import { ShoppingBag, Trash2, Plus, Minus, ArrowRight, Tag, X } from 'lucide-react';
import { CartItem } from '../types';
import { PROMO_CODES } from '../data/products';

interface CartProps {
  items: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onProceedToCheckout: (discountPct: number, promoCodeUsed: string) => void;
}

export default function Cart({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}: CartProps) {
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [discountPct, setDiscountPct] = useState(0);
  const [promoError, setPromoError] = useState('');

  const handleApplyPromo = () => {
    setPromoError('');
    const code = promoInput.toUpperCase().trim();
    if (PROMO_CODES[code] !== undefined) {
      setDiscountPct(PROMO_CODES[code]);
      setAppliedPromo(code);
      setPromoInput('');
    } else {
      setPromoError('Invalid coupon code');
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo('');
    setDiscountPct(0);
  };

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const discountAmount = Math.round((subtotal * discountPct) / 100);
  const shippingFee = subtotal > 10000 || subtotal === 0 ? 0 : 500;
  const estimatedTax = Math.round((subtotal - discountAmount) * 0.18); // 18% GST for India
  const orderTotal = subtotal - discountAmount + shippingFee + estimatedTax;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 pb-20 flex flex-col h-full">
      {/* Header */}
      <div className="sticky top-0 z-20 px-4 py-3 bg-slate-950/95 backdrop-blur-md border-b border-slate-800 flex items-center justify-between shadow-sm">
        <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-teal-400" />
          Secure Shopping Cart
        </h2>
        <span className="text-xs font-semibold bg-slate-900 px-2.5 py-1 rounded-md text-slate-300 border border-slate-800">
          {items.reduce((sum, item) => sum + item.quantity, 0)} Items
        </span>
      </div>

      {items.length === 0 ? (
        /* Empty State */
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center my-auto">
          <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 mb-4 shadow-sm animate-pulse">
            <ShoppingBag className="w-8 h-8 text-teal-400" />
          </div>
          <h3 className="text-sm font-bold text-slate-200 mb-1">Your cart is empty</h3>
          <p className="text-xs text-slate-400 max-w-xs mb-6 leading-normal">
            Explore Vanguard secure offerings and find premium products designed to perform.
          </p>
        </div>
      ) : (
        /* Items List */
        <div className="flex-1 p-4 space-y-3">
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 bg-slate-900 border border-slate-800/80 rounded-xl p-3 relative hover:border-teal-500 transition-colors shadow-sm"
              >
                {/* Product image */}
                <div className="w-16 h-16 rounded-lg bg-slate-950 border border-slate-800 overflow-hidden shrink-0">
                  <img
                    src={item.product.images[0]}
                    alt={item.product.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Details info */}
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <h4 className="text-xs font-bold text-slate-100 truncate pr-6">
                      {item.product.name}
                    </h4>
                    
                    {/* Size and color details */}
                    <div className="flex gap-2 mt-1">
                      {item.selectedColor && (
                        <span className="text-[10px] bg-slate-950 text-slate-300 border border-slate-800 px-2 py-0.5 rounded font-bold">
                          {item.selectedColor}
                        </span>
                      )}
                      {item.selectedSize && (
                        <span className="text-[10px] bg-slate-950 text-slate-300 border border-slate-800 px-2 py-0.5 rounded font-bold">
                          {item.selectedSize}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-2.5">
                    {/* Price */}
                    <span className="text-sm font-bold text-slate-100">
                      ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                    </span>

                    {/* Quantity selectors */}
                    <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-lg border border-slate-800">
                      <button
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-mono font-bold text-slate-100 w-4 text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Delete button */}
                <button
                  onClick={() => onRemoveItem(item.id)}
                  className="absolute top-3 right-3 p-1.5 text-slate-500 hover:text-rose-400 transition-colors"
                  title="Remove item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Promo code drawer */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 mt-4 space-y-3 shadow-sm">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <Tag className="w-3.5 h-3.5 text-teal-400" /> Promo Code
            </span>

            {appliedPromo ? (
              <div className="flex items-center justify-between bg-teal-500/10 border border-teal-500/20 px-3 py-2 rounded-lg text-xs font-medium text-teal-300">
                <span className="flex items-center gap-1.5 font-bold">
                  Code Applied: <strong className="text-teal-200">{appliedPromo}</strong> ({discountPct}% OFF)
                </span>
                <button
                  onClick={handleRemovePromo}
                  className="p-1 hover:bg-teal-500/20 rounded-md transition-colors text-teal-400 hover:text-teal-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter coupon (WELCOME10, LUXE20)"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value);
                      setPromoError('');
                    }}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-teal-500 uppercase tracking-wider font-bold"
                  />
                  <button
                    onClick={handleApplyPromo}
                    className="bg-teal-500 hover:bg-teal-600 text-slate-950 px-4 py-2 rounded-lg text-xs font-bold transition-colors border border-teal-500"
                  >
                    Apply
                  </button>
                </div>
                {promoError && <p className="text-[10px] text-rose-400 font-semibold pl-1">{promoError}</p>}
              </div>
            )}
          </div>

          {/* Checkout Totals Summary */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mt-4 space-y-3 shadow-sm">
            <h4 className="text-xs uppercase tracking-wider text-slate-400 font-bold border-b border-slate-800 pb-2">
              Secure Checkout Invoice
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Subtotal</span>
                <span className="text-slate-200 font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {discountPct > 0 && (
                <div className="flex justify-between text-teal-400 font-semibold">
                  <span>Discount ({discountPct}%)</span>
                  <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Shipping Fee</span>
                <span className="text-slate-200 font-semibold">
                  {shippingFee === 0 ? <span className="text-teal-400 text-[10px] font-bold uppercase tracking-wider bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20">FREE</span> : `₹${shippingFee.toLocaleString('en-IN')}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Estimated GST (18%)</span>
                <span className="text-slate-200 font-semibold">₹{estimatedTax.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-slate-100 pt-2 border-t border-slate-800">
                <span>Secure Total Amount</span>
                <span className="text-teal-400">₹{orderTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Secure CTA */}
          <div className="pt-2">
            <button
              onClick={() => onProceedToCheckout(discountPct, appliedPromo)}
              className="w-full py-4 bg-teal-500 hover:bg-teal-600 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.98]"
            >
              PROCEED TO SECURE CHECKOUT
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
