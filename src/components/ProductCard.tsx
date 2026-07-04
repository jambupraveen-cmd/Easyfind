import React, { useState } from 'react';
import { Heart, Star, ShoppingCart, Share2, Check } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  key?: string;
  product: Product;
  onSelect: (product: Product) => void;
  isWishlisted: boolean;
  onToggleWishlist: () => void;
  onAddToCart: (product: Product, size?: string, color?: string) => void;
}

export default function ProductCard({
  product,
  onSelect,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
}: ProductCardProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const baseUrl = window.location.origin + window.location.pathname;
    const shareUrl = `${baseUrl}?productId=${product.id}`;
    const text = `Check out ${product.name} on EasyFind0 for only ₹${product.price.toLocaleString('en-IN')}!`;
    const shareData = {
      title: product.name,
      text: text,
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.log('Share failed or was canceled:', err);
        await copyToClipboard(shareUrl);
      }
    } else {
      await copyToClipboard(shareUrl);
    }
  };

  const copyToClipboard = async (url: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link', err);
    }
  };

  return (
    <div className="group relative bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-blue-400 hover:shadow-lg transition-all duration-300 shadow-sm">
      {/* Wishlist button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleWishlist();
        }}
        className="absolute top-3 right-3 z-10 p-2 bg-white/90 hover:bg-white backdrop-blur-md rounded-full border border-slate-200 text-slate-500 hover:text-rose-500 hover:shadow-sm transition-colors"
      >
        <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
      </button>

      {/* Share button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          handleShare();
        }}
        className="absolute top-[48px] right-3 z-10 p-2 bg-white/90 hover:bg-white backdrop-blur-md rounded-full border border-slate-200 text-slate-500 hover:text-blue-600 hover:shadow-sm transition-colors"
        title="Share product"
      >
        {copied ? (
          <Check className="w-4 h-4 text-teal-600" />
        ) : (
          <Share2 className="w-4 h-4" />
        )}
      </button>

      {/* Link copied tooltip badge */}
      {copied && (
        <div className="absolute top-[52px] right-14 z-20 bg-slate-900/95 backdrop-blur-sm text-white text-[9px] font-black tracking-wider uppercase px-2 py-1 rounded shadow-md pointer-events-none animate-pulse">
          Copied!
        </div>
      )}

      {/* Product Image */}
      <div 
        onClick={() => onSelect(product)}
        className="aspect-square w-full overflow-hidden bg-slate-50 relative cursor-pointer border-b border-slate-100"
      >
        <img
          src={product.images[0]}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
        />
        {product.inStock && product.stock !== undefined && product.stock > 0 && product.stock < 5 && (
          <div className="absolute top-3 left-3 z-10">
            <span className="bg-amber-500/95 backdrop-blur-sm text-white border border-amber-400/30 px-2 py-0.5 rounded-md text-[9px] font-black tracking-wide uppercase shadow-sm flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
              Low Stock ({product.stock})
            </span>
          </div>
        )}
        {!product.inStock && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-[1.5px] flex items-center justify-center">
            <span className="bg-slate-900 text-white border border-slate-800 px-3 py-1 rounded text-[10px] font-bold tracking-wide uppercase">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Information Body */}
      <div className="p-3 flex-1 flex flex-col justify-between">
        <div className="cursor-pointer" onClick={() => onSelect(product)}>
          {/* Category */}
          <span className="text-[10px] uppercase tracking-wider text-blue-600 font-bold bg-blue-50 px-2.5 py-0.5 rounded border border-blue-100 inline-block">
            {product.category}
          </span>
          {/* Name */}
          <h3 className="text-sm font-bold text-slate-900 line-clamp-2 mt-2 group-hover:text-blue-600 transition-colors">
            {product.name}
          </h3>

          {/* Rating */}
          <div className="flex items-center gap-1 mt-1.5">
            <div className="flex text-amber-500">
              <Star className="w-3 h-3 fill-current" />
            </div>
            <span className="text-xs text-slate-700 font-medium">{product.rating}</span>
            <span className="text-[10px] text-slate-500">({product.reviewCount} reviews)</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100">
          <span className="text-base font-bold text-slate-900">₹{product.price.toLocaleString('en-IN')}</span>
          
          <button
            onClick={() => onSelect(product)}
            className="text-[10px] font-black uppercase tracking-wider text-blue-600 hover:text-blue-700 font-sans cursor-pointer flex items-center gap-1"
          >
            <span>View Details</span>
          </button>
        </div>
      </div>
    </div>
  );
}
