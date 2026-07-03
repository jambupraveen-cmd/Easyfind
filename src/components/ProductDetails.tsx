import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, Star, Heart, ShieldCheck, Truck, RefreshCw, 
  ShoppingCart, Check, Trash2, User, CheckCircle, MessageSquare 
} from 'lucide-react';
import { Product, ProductReview } from '../types';
import { getProductReviews, submitProductReview } from '../lib/firebase';

interface ProductDetailsProps {
  product: Product;
  onBack: () => void;
  isWishlisted: boolean;
  onToggleWishlist: () => void;
  onAddToCart: (product: Product, size?: string, color?: string) => void;
  onBuyNow: (product: Product, size?: string, color?: string) => void;
  currentUser: any;
  hasPurchased: boolean;
  onReviewSubmitted?: () => void;
}

export default function ProductDetails({
  product,
  onBack,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  currentUser,
  hasPurchased,
  onReviewSubmitted,
}: ProductDetailsProps) {
  const [activeImage, setActiveImage] = useState(product.images[0]);
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || '');
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0] || '');
  const [addedAlert, setAddedAlert] = useState(false);

  // Reviews states
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Review Form state
  const [formRating, setFormRating] = useState(5);
  const [formComment, setFormComment] = useState('');
  const [hasReviewed, setHasReviewed] = useState(false);

  // Load reviews on product mount
  const loadReviews = () => {
    setReviewsLoading(true);
    getProductReviews(product.id).then((revs) => {
      setReviews(revs);
      setReviewsLoading(false);
      
      // Check if user already reviewed this product
      if (currentUser) {
        const userReviewed = revs.some((r) => r.userId === currentUser.uid);
        setHasReviewed(userReviewed);
      }
    });
  };

  useEffect(() => {
    loadReviews();
    setActiveImage(product.images[0]);
    setSelectedSize(product.sizes?.[0] || '');
    setSelectedColor(product.colors?.[0] || '');
    setSubmitSuccess(false);
    setFormComment('');
    setFormRating(5);
  }, [product.id, currentUser]);

  // Aggregate stats calculation
  const additionalReviewsCount = reviews.length;
  const baseRating = product.rating || 4.5;
  const baseCount = product.reviewCount || 50;

  const totalReviewsCount = baseCount + additionalReviewsCount;
  const totalRatingSum = (baseRating * baseCount) + reviews.reduce((sum, r) => sum + r.rating, 0);
  const computedAverageRating = totalReviewsCount > 0 ? (totalRatingSum / totalReviewsCount) : baseRating;
  const displayRating = computedAverageRating.toFixed(1);

  const handleAddToCart = () => {
    onAddToCart(product, selectedSize || undefined, selectedColor || undefined);
    setAddedAlert(true);
    setTimeout(() => setAddedAlert(false), 2000);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!formComment.trim()) {
      setSubmitError('Please enter a written comment for your review.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');

    try {
      await submitProductReview({
        productId: product.id,
        userId: currentUser.uid,
        userDisplayName: currentUser.displayName || currentUser.email?.split('@')[0] || 'Anonymous Buyer',
        rating: formRating,
        comment: formComment.trim(),
      });

      setFormComment('');
      setFormRating(5);
      setSubmitSuccess(true);
      
      // Refresh local reviews state
      loadReviews();

      // Callback to notify parent (App.tsx) to update global average ratings
      if (onReviewSubmitted) {
        onReviewSubmitted();
      }
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-white pb-24 relative">
      {/* Detail Sticky Header */}
      <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <button
          onClick={onBack}
          className="p-2 -ml-2 text-slate-600 hover:text-blue-600 transition-colors flex items-center gap-1 text-xs font-bold"
        >
          <ChevronLeft className="w-5 h-5 text-blue-600" />
          Back to Store
        </button>
        <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">PRODUCT DETAIL</span>
        <button
          onClick={onToggleWishlist}
          className="p-2 -mr-2 text-slate-400 hover:text-rose-500 transition-colors"
        >
          <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
      </div>

      {/* Slide confirmation toast */}
      {addedAlert && (
        <div className="absolute top-16 left-4 right-4 z-50 bg-blue-600 text-white px-4 py-3 rounded-lg shadow-lg font-bold text-xs flex items-center justify-between animate-bounce">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4" /> Added to your shopping cart!
          </span>
        </div>
      )}

      {/* Image Carousel Screen */}
      <div className="bg-slate-50/50 p-4 border-b border-slate-200">
        <div className="aspect-square w-full rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
          <img
            src={activeImage}
            alt={product.name}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Thumbnails */}
        {product.images.length > 1 && (
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-none justify-center">
            {product.images.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImage(img)}
                className={`w-14 h-14 rounded-lg overflow-hidden border bg-white shrink-0 transition-all ${
                  activeImage === img ? 'border-blue-500 scale-105 ring-2 ring-blue-100' : 'border-slate-200 opacity-60'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Info Panel */}
      <div className="p-4 space-y-4">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-blue-600 font-extrabold bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100 inline-block">
            {product.category}
          </span>
          <h2 className="text-xl font-black text-slate-900 tracking-tight mt-3 leading-tight">
            {product.name}
          </h2>
          <div className="flex items-center gap-2 mt-2">
            <div className="flex text-amber-500 items-center">
              <Star className="w-4 h-4 fill-current" />
              <span className="text-xs font-bold text-slate-800 ml-1">{displayRating}</span>
            </div>
            <span className="text-xs text-slate-300">|</span>
            <span className="text-xs text-slate-500">{totalReviewsCount} verified ratings</span>
          </div>
        </div>

        {/* Price Tag */}
        <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500 uppercase tracking-wider font-bold">Secure Purchase Price</span>
          <span className="text-2xl font-black text-blue-900">₹{product.price.toLocaleString('en-IN')}</span>
        </div>

        {/* Select color */}
        {product.colors && product.colors.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700">Select Variant: {selectedColor}</span>
            <div className="flex gap-2">
              {product.colors.map((color) => (
                <button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    selectedColor === color
                      ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold'
                      : 'border-slate-200 text-slate-600 bg-white hover:border-slate-300'
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Select size */}
        {product.sizes && product.sizes.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700">Select Size: {selectedSize}</span>
            <div className="flex gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    selectedSize === size
                      ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold'
                      : 'border-slate-200 text-slate-600 bg-white hover:border-slate-300'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Product Description */}
        <div className="space-y-1">
          <h4 className="text-xs uppercase tracking-wider text-slate-400 font-bold">About this item</h4>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">{product.description}</p>
        </div>

        {/* Product Specs */}
        <div className="space-y-1.5 pt-1">
          <h4 className="text-xs uppercase tracking-wider text-slate-400 font-bold">Specifications</h4>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 shadow-sm">
            {Object.entries(product.specs).map(([key, value]) => (
              <div key={key} className="flex justify-between p-2.5 text-xs">
                <span className="text-slate-500 font-semibold">{key}</span>
                <span className="text-slate-800 font-medium">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Guarantees */}
        <div className="grid grid-cols-3 gap-2 py-2 border-t border-b border-slate-100 text-center">
          <div className="flex flex-col items-center p-2">
            <ShieldCheck className="w-5 h-5 text-blue-600 mb-1" />
            <span className="text-[10px] text-slate-700 font-bold leading-tight">Secure Escrow</span>
          </div>
          <div className="flex flex-col items-center p-2">
            <Truck className="w-5 h-5 text-blue-600 mb-1" />
            <span className="text-[10px] text-slate-700 font-bold leading-tight">Priority Air</span>
          </div>
          <div className="flex flex-col items-center p-2">
            <RefreshCw className="w-5 h-5 text-blue-600 mb-1" />
            <span className="text-[10px] text-slate-700 font-bold leading-tight">Authentic Check</span>
          </div>
        </div>

        {/* REVIEWS & RATINGS SYSTEM SECTION */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-sm font-black text-slate-900 tracking-tight uppercase flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-blue-600" /> Customer Reviews ({totalReviewsCount})
            </h3>
            <span className="text-xs text-slate-400 font-semibold font-mono">Rating: {displayRating}/5.0</span>
          </div>

          {/* Average Rating Breakdown Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex gap-4 items-center">
            <div className="text-center shrink-0 border-r border-slate-200 pr-4">
              <p className="text-3xl font-black text-slate-900">{displayRating}</p>
              <div className="flex text-amber-500 justify-center mt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star 
                    key={star} 
                    className={`w-3.5 h-3.5 ${star <= Math.round(computedAverageRating) ? 'fill-current text-amber-500' : 'text-slate-300'}`} 
                  />
                ))}
              </div>
              <p className="text-[9px] text-slate-400 mt-1 font-semibold">{totalReviewsCount} ratings</p>
            </div>
            
            <div className="flex-1 space-y-1">
              <p className="text-xs font-bold text-slate-800">Verified Experience Guarantee</p>
              <p className="text-[10px] text-slate-500 leading-normal">
                Every review on LuxeCart is protected by secure client checks. Only verified purchasers can provide star ratings and written comments.
              </p>
            </div>
          </div>

          {/* Interactive Review Submission Form */}
          {currentUser && hasPurchased && !hasReviewed && (
            <form onSubmit={handleSubmitReview} className="bg-blue-50/50 border border-blue-100 p-4 rounded-xl space-y-3.5 shadow-sm">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-black text-slate-900 uppercase tracking-tight">Write a Verified Review</span>
              </div>
              
              <p className="text-[10px] text-slate-600">
                You ordered this product on LuxeCart. Share your ratings and written experience below.
              </p>

              {/* Star Rating Selection */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Your Rating</label>
                <div className="flex gap-1.5 items-center">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      type="button"
                      key={val}
                      onClick={() => setFormRating(val)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star 
                        className={`w-6 h-6 ${val <= formRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} 
                      />
                    </button>
                  ))}
                  <span className="text-xs font-extrabold text-slate-700 ml-2">
                    {formRating === 5 ? 'Excellent ⭐️' : 
                     formRating === 4 ? 'Very Good 👍' : 
                     formRating === 3 ? 'Average 👌' : 
                     formRating === 2 ? 'Poor 👎' : 'Terrible 😡'}
                  </span>
                </div>
              </div>

              {/* Written comment */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Your Review</label>
                <textarea
                  value={formComment}
                  onChange={(e) => setFormComment(e.target.value)}
                  placeholder="Share details about durability, sound quality, usability, or design..."
                  rows={3}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-600 font-medium placeholder-slate-400"
                />
              </div>

              {submitError && (
                <p className="text-[11px] text-rose-600 font-semibold">{submitError}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-lg text-xs flex items-center justify-center gap-2 transition-all shadow-md"
              >
                {submitting ? (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : 'SUBMIT SECURE REVIEW'}
              </button>
            </form>
          )}

          {/* Prompt to Sign In or message about verified purchase */}
          {!currentUser ? (
            <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-center text-[10px] text-slate-500">
              Please sign in to your secure LuxeCart account to review your purchased items.
            </div>
          ) : !hasPurchased ? (
            <div className="bg-slate-50 border border-slate-100 p-3 rounded-lg text-left text-[10px] text-slate-400 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-500/80 shrink-0" />
              <span>Verified Purchase Requirement: Reviews are exclusive to customers who placed orders for this product.</span>
            </div>
          ) : hasReviewed ? (
            <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-lg text-left text-[10px] text-emerald-800 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Thank you! Your verified review is successfully published on LuxeCart.</span>
            </div>
          ) : null}

          {/* List of Reviews */}
          <div className="space-y-3">
            {reviewsLoading ? (
              <div className="text-center py-4">
                <div className="w-6 h-6 border-2 border-blue-600/20 border-t-blue-600 rounded-full animate-spin mx-auto" />
              </div>
            ) : reviews.length > 0 ? (
              reviews.map((rev) => (
                <div key={rev.id} className="border border-slate-100 bg-white p-3.5 rounded-xl space-y-2 shadow-sm">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-black text-[10px] border border-slate-200">
                          <User className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs font-black text-slate-800">{rev.userDisplayName}</span>
                        <span className="text-[8px] bg-emerald-50 text-emerald-700 font-bold px-1.5 py-0.5 rounded border border-emerald-100 flex items-center gap-0.5">
                          <Check className="w-2.5 h-2.5" /> Verified Purchase
                        </span>
                      </div>
                      
                      {/* Rating stars */}
                      <div className="flex text-amber-500 gap-0.5 mt-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star 
                            key={star} 
                            className={`w-3 h-3 ${star <= rev.rating ? 'fill-current text-amber-500' : 'text-slate-200'}`} 
                          />
                        ))}
                      </div>
                    </div>

                    <span className="text-[9px] font-mono text-slate-400">
                      {new Date(rev.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed pl-1 font-medium">{rev.comment}</p>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-[11px] text-slate-400">
                No custom written reviews have been submitted for this item yet. Be the first to add your feedback!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Action CTA */}
      <div className="absolute bottom-0 left-0 right-0 p-3 bg-white/95 backdrop-blur-md border-t border-slate-200 z-10 shadow-lg flex gap-2.5">
        <button
          disabled={!product.inStock}
          onClick={handleAddToCart}
          className={`flex-1 py-3.5 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md ${
            product.inStock
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 active:scale-[0.98]'
              : 'bg-slate-100 text-slate-400 cursor-not-allowed w-full'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          {product.inStock ? 'ADD TO CART' : 'OUT OF STOCK'}
        </button>
        {product.inStock && (
          <button
            onClick={() => onBuyNow(product, selectedSize || undefined, selectedColor || undefined)}
            className="flex-1 py-3.5 rounded-lg font-black text-xs flex items-center justify-center gap-2 transition-all shadow-md bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200 active:scale-[0.98]"
          >
            BUY NOW
          </button>
        )}
      </div>
    </div>
  );
}

