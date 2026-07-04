import React from 'react';
import { 
  Tag, Briefcase, Laptop, Cpu, Smartphone,
  ChevronRight, ArrowRight, Sparkles, Baby, Home, Shirt, 
  Gem, Glasses, Palette, Droplet 
} from 'lucide-react';
import { Product } from '../types';
import { CATEGORIES } from '../data/products';

interface CategoriesViewProps {
  products: Product[];
  onSelectCategory: (category: string) => void;
  onSelectProduct: (product: Product) => void;
}

const categoryMetadata: Record<string, {
  icon: React.ComponentType<any>;
  description: string;
  gradient: string;
  textColor: string;
  borderColor: string;
  bgColor: string;
  image: string;
}> = {
  'All': {
    icon: Tag,
    description: 'Complete catalog of items',
    gradient: 'from-cyan-500/10 to-blue-500/10',
    textColor: 'text-cyan-400',
    borderColor: 'border-cyan-500/20',
    bgColor: 'bg-cyan-500/5',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=400',
  },
  'Electronics': {
    icon: Cpu,
    description: 'High-performance computing and smart circuitry',
    gradient: 'from-violet-500/10 to-purple-500/10',
    textColor: 'text-purple-400',
    borderColor: 'border-purple-500/20',
    bgColor: 'bg-purple-500/5',
    image: 'https://images.unsplash.com/photo-1601524909162-be87252be298?auto=format&fit=crop&q=80&w=400',
  },
  'Tech Gadgets': {
    icon: Smartphone,
    description: 'Wrist computers, mechanical inputs & accessories',
    gradient: 'from-blue-500/10 to-indigo-500/10',
    textColor: 'text-blue-400',
    borderColor: 'border-blue-500/20',
    bgColor: 'bg-blue-500/5',
    image: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&q=80&w=400',
  },
  'Bags': {
    icon: Briefcase,
    description: 'Technical daily carry packs',
    gradient: 'from-amber-500/10 to-yellow-500/10',
    textColor: 'text-amber-400',
    borderColor: 'border-amber-500/20',
    bgColor: 'bg-amber-500/5',
    image: 'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&q=80&w=400',
  },
  'Home & Office': {
    icon: Laptop,
    description: 'Ambient space essentials',
    gradient: 'from-emerald-500/10 to-teal-500/10',
    textColor: 'text-emerald-400',
    borderColor: 'border-emerald-500/20',
    bgColor: 'bg-emerald-500/5',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=400',
  },
  'Kids Wear': {
    icon: Baby,
    description: 'Premium organic knitwear',
    gradient: 'from-pink-500/10 to-rose-500/10',
    textColor: 'text-pink-400',
    borderColor: 'border-pink-500/20',
    bgColor: 'bg-pink-500/5',
    image: 'https://images.unsplash.com/photo-1515488042361-404e9250afef?auto=format&fit=crop&q=80&w=400',
  },
  'Home Needs': {
    icon: Home,
    description: 'Modern ambient appliances',
    gradient: 'from-sky-500/10 to-cyan-500/10',
    textColor: 'text-sky-400',
    borderColor: 'border-sky-500/20',
    bgColor: 'bg-sky-500/5',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=400',
  },
  'Men Fashion': {
    icon: Shirt,
    description: 'Structured merino outwear',
    gradient: 'from-indigo-500/10 to-blue-500/10',
    textColor: 'text-indigo-400',
    borderColor: 'border-indigo-500/20',
    bgColor: 'bg-indigo-500/5',
    image: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&q=80&w=400',
  },
  'Women Fashion': {
    icon: Gem,
    description: 'Luxury cashmere items',
    gradient: 'from-fuchsia-500/10 to-pink-500/10',
    textColor: 'text-fuchsia-400',
    borderColor: 'border-fuchsia-500/20',
    bgColor: 'bg-fuchsia-500/5',
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=400',
  },
  'Accessories': {
    icon: Glasses,
    description: 'Carbon pocket accessories',
    gradient: 'from-amber-500/10 to-orange-500/10',
    textColor: 'text-amber-400',
    borderColor: 'border-amber-500/20',
    bgColor: 'bg-amber-500/5',
    image: 'https://images.unsplash.com/photo-1509319117193-57bab727e09d?auto=format&fit=crop&q=80&w=400',
  },
  'Makeup': {
    icon: Palette,
    description: 'Radiant botanical pigments',
    gradient: 'from-red-500/10 to-rose-500/10',
    textColor: 'text-rose-400',
    borderColor: 'border-rose-500/20',
    bgColor: 'bg-rose-500/5',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=400',
  },
  'Skin Care': {
    icon: Droplet,
    description: 'Overnight moisture barrier',
    gradient: 'from-teal-500/10 to-emerald-500/10',
    textColor: 'text-teal-400',
    borderColor: 'border-teal-500/20',
    bgColor: 'bg-teal-500/5',
    image: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&q=80&w=400',
  },
};

export default function CategoriesView({
  products,
  onSelectCategory,
  onSelectProduct,
}: CategoriesViewProps) {
  // Compute product count per category
  const getProductCount = (category: string) => {
    if (category === 'All') return products.length;
    return products.filter((p) => p.category === category).length;
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-950">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 px-4 py-4 bg-slate-950/90 backdrop-blur-md border-b border-slate-900/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-teal-500/10 border border-teal-500/25 flex items-center justify-center text-teal-400 shadow-inner">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-black text-white tracking-tight uppercase">Product Sectors</h2>
            <p className="text-[9px] text-slate-500 font-bold font-mono tracking-wider">PREMIUM CLASSIFICATION GRAPH</p>
          </div>
        </div>
        <span className="text-[10px] font-mono bg-slate-900 text-teal-400 px-2.5 py-1 rounded-full border border-slate-800/80 font-bold">
          {CATEGORIES.length} Categories
        </span>
      </div>

      {/* Main Categories Scrollable Grid - 2 columns! */}
      <div className="flex-1 overflow-y-auto p-4 pb-24 scrollbar-none">
        <div className="grid grid-cols-2 gap-3.5">
          {CATEGORIES.map((cat) => {
            const meta = categoryMetadata[cat] || categoryMetadata['All'];
            const IconComponent = meta.icon;
            const count = getProductCount(cat);

            return (
              <div 
                key={cat} 
                onClick={() => onSelectCategory(cat)}
                className={`bg-slate-950 border ${meta.borderColor} rounded-2xl p-3.5 flex flex-col justify-between cursor-pointer relative overflow-hidden transition-all duration-300 hover:border-slate-700/80 hover:-translate-y-0.5 active:scale-95 group shadow-sm hover:shadow-md h-[155px]`}
              >
                {/* Visual Ambient Color Gradient */}
                <div className={`absolute inset-0 bg-gradient-to-br ${meta.gradient} opacity-25 group-hover:opacity-35 transition-all duration-300 pointer-events-none`} />
                
                <div className="relative z-10 flex flex-col gap-2.5 h-full">
                  {/* Card Header (Icon & Badge) */}
                  <div className="flex items-start justify-between">
                    <div className={`w-9 h-9 rounded-xl ${meta.bgColor} border ${meta.borderColor} flex items-center justify-center ${meta.textColor} shadow-md transition-transform duration-300 group-hover:scale-105`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <span className="text-[9px] font-mono bg-slate-950/85 text-slate-300 px-2 py-0.5 rounded-md border border-slate-900/80 font-bold shadow-sm">
                      {count} items
                    </span>
                  </div>

                  {/* Category Title & Info */}
                  <div className="space-y-1 mt-0.5">
                    <h3 className="text-xs font-black text-white tracking-tight uppercase group-hover:text-teal-400 transition-colors">
                      {cat}
                    </h3>
                    <p className="text-[10px] text-slate-300 leading-normal line-clamp-2 font-medium">
                      {meta.description}
                    </p>
                  </div>

                  {/* Navigation Footer Indicator */}
                  <div className="pt-2 mt-auto border-t border-slate-900/60 flex items-center justify-between text-[9px] font-bold text-slate-400 group-hover:text-teal-400 transition-colors">
                    <span>Explore Shop</span>
                    <ChevronRight className="w-3 h-3 transition-transform duration-300 group-hover:translate-x-1 text-slate-500 group-hover:text-teal-400" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
