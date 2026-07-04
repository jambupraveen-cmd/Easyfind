import { Product } from '../types';

export const PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'AeroGlide Wireless Over-Ear Headphones',
    price: 23900,
    rating: 4.8,
    reviewCount: 342,
    description: 'Acoustic perfection with adaptive noise canceling, high-fidelity transducers, memory foam cushions, and 45-hour battery.',
    category: 'Electronics',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Driver Size': '40mm Neodymium',
      'Bluetooth Version': '5.3 LE Audio',
      'Battery Life': 'Up to 45 hours (ANC off)',
      'Charging Time': '15-min fast charge for 5 hrs',
      'Frequency Response': '10Hz - 40,000Hz',
      'Weight': '250g'
    },
    colors: ['Obsidian Black', 'Pristine White', 'Space Gray'],
    inStock: true,
    featured: true,
    stock: 12
  },
  {
    id: 'prod-2',
    name: 'ChronoPulse Elite Sports Smartwatch',
    price: 27900,
    rating: 4.9,
    reviewCount: 189,
    description: 'Advanced health companion with 1.4-inch AMOLED display, titanium chassis, heart-rate tracking, mapping, and dual-band GPS.',
    category: 'Tech Gadgets',
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Display': '1.4" Sapphire AMOLED, 454x454px',
      'Materials': 'Titanium Frame, Fluoroelastomer Band',
      'Water Resistance': '100m (10 ATM)',
      'Sensors': 'Optical Heart Rate, SpO2, ECG, Barometer',
      'Battery Life': 'Up to 14 days in Smartwatch Mode'
    },
    sizes: ['42mm', '46mm'],
    colors: ['Titanium Orange', 'Stealth Black', 'Alpine Green'],
    inStock: true,
    featured: true,
    stock: 8
  },
  {
    id: 'prod-3',
    name: 'Keystone Mechanical Ergonomic Keyboard',
    price: 15100,
    rating: 4.7,
    reviewCount: 95,
    description: 'Minimalist hot-swappable mechanical keyboard with gasket-mounting, lubricated linear switches, and walnut housing for warm acoustics.',
    category: 'Tech Gadgets',
    images: [
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Form Factor': '75% Layout (84 Keys)',
      'Switches': 'Gateron Custom Linear Switches',
      'Keycaps': 'Double-shot PBT Cherry Profile',
      'Connectivity': 'Bluetooth 5.1, 2.4Ghz Wireless, USB-C',
      'Backlight': 'South-facing Customizable RGB'
    },
    colors: ['Walnut/Sand', 'Industrial Gray'],
    inStock: true,
    featured: false,
    stock: 3
  },
  {
    id: 'prod-4',
    name: 'Nomad Shell Full-Grain Leather Backpack',
    price: 19600,
    rating: 4.6,
    reviewCount: 124,
    description: 'Handcrafted full-grain leather backpack. Features a dedicated 16-inch laptop compartment and quick-access magnetic straps.',
    category: 'Bags',
    images: [
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Material': 'Full-Grain Vegetable Tanned Leather',
      'Capacity': '22 Liters',
      'Hardware': 'YKK Excella Solid Brass Zippers',
      'Device Slot': 'Fits up to 16" MacBook Pro',
      'Dimensions': '18" x 12.5" x 6"'
    },
    colors: ['Cognac Brown', 'Matte Black', 'Olive Drab'],
    inStock: true,
    featured: false,
    stock: 15
  },
  {
    id: 'prod-5',
    name: 'Lumina Arch Minimalist Desk Lamp',
    price: 9600,
    rating: 4.5,
    reviewCount: 68,
    description: 'Minimalist desk lamp with fluid dimming, circadian-adaptive light, and a 15W Qi wireless charging base.',
    category: 'Home & Office',
    images: [
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Power Consumption': '12W Max',
      'Wireless Charger': '15W Qi-certified',
      'Color Temp Range': '2700K - 6500K Dual LED',
      'CRI (Ra)': '95+ True Color Fidelity',
      'Materials': 'Anodized Aluminum & Solid Red Oak'
    },
    colors: ['Satin Silver', 'Carbon Space'],
    inStock: true,
    featured: false,
    stock: 4
  },
  {
    id: 'prod-6',
    name: 'AeroBuds Pro Noise-Isolating Earbuds',
    price: 12700,
    rating: 4.8,
    reviewCount: 212,
    description: 'Remarkably compact, sound-redefining true wireless earbuds. Includes smart ear-canal adaptive equalizer, multi-point device switching, crystal-clear 6-microphone call arrays, and an IPX7 waterproof rating for heavy workouts.',
    category: 'Electronics',
    images: [
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Waterproof Rating': 'IPX7 Protected',
      'Codec Support': 'AAC, aptX Adaptive, LDAC',
      'Mic Array': '6 MEMS beamforming mics',
      'Case Charging': 'USB-C and Qi wireless charging'
    },
    colors: ['Carbon Black', 'Soft Pearl'],
    inStock: true,
    featured: false
  },
  {
    id: 'prod-7',
    name: 'LuxeMini Organic Cotton Knit Set',
    price: 6300,
    rating: 4.9,
    reviewCount: 43,
    description: 'Ultra-soft, organic knit set for children. Hypoallergenic, sustainably sourced cotton, designed with premium flatlock comfort seams that never scratch or pull.',
    category: 'Kids Wear',
    images: [
      'https://images.unsplash.com/photo-1519700148945-15c4d736b37a?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Material': '100% GOTS Certified Organic Cotton',
      'Sizes': '12M, 24M, 3T, 4T, 5T',
      'Safety': 'OEKO-TEX Standard 100 Certified',
      'Care': 'Machine wash cold, tumble dry low'
    },
    colors: ['Creamy Oat', 'Sage Green', 'Dusty Rose'],
    inStock: true,
    featured: true,
    stock: 2
  },
  {
    id: 'prod-8',
    name: 'HydroGlow Ultrasonic Smart Diffuser',
    price: 7100,
    rating: 4.7,
    reviewCount: 156,
    description: 'Transform your living environment. Equipped with quiet ultrasonic diffusion, programmable schedule syncing, custom multi-color ambient lighting bar, and automatic dry-shutoff sensors.',
    category: 'Home Needs',
    images: [
      'https://images.unsplash.com/photo-1519183071298-a2962feb14f4?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Capacity': '500ml Reservoir',
      'Coverage Area': 'Up to 450 sq ft',
      'Runtime': 'Up to 12 hours continuous',
      'Noise Level': '< 20dB Ultra-quiet',
      'Smart App': 'Compatible via Bluetooth'
    },
    colors: ['Earthy Clay', 'Basalt Gray', 'Pure Alabaster'],
    inStock: true,
    featured: true
  },
  {
    id: 'prod-9',
    name: 'Ventis Airflow Merino Knit Blazer',
    price: 14800,
    rating: 4.8,
    reviewCount: 88,
    description: 'Unstructured blazer tailored with precision. Engineered from fine temperature-regulating Merino wool knit, featuring invisible zip card slots and wrinkle-resistant travel packability.',
    category: 'Men Fashion',
    images: [
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Material': '75% Australian Merino Wool, 25% Recycled Poly',
      'Fit': 'Modern Tailored Comfort',
      'Pockets': '2 exterior patch, 2 interior hidden secure pockets',
      'Weight': 'Lightweight unstructured structure'
    },
    colors: ['Navy Heather', 'Deep Charcoal', 'Olive Forest'],
    inStock: true,
    featured: true
  },
  {
    id: 'prod-10',
    name: 'Solace Pure Cashmere Draped Cardigan',
    price: 16800,
    rating: 4.9,
    reviewCount: 112,
    description: 'Pure, unmatched luxury. Spun from double-ply grade-A Mongolian cashmere, featuring an open draped silhouette, ribbed shawl neck collar, and extra-long sleeves for ultimate coziness.',
    category: 'Women Fashion',
    images: [
      'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Material': '100% Premium Mongolian Cashmere',
      'Weight': 'Medium 12-gauge knit',
      'Care': 'Hand wash warm or eco-dry clean'
    },
    colors: ['Oatmeal Melange', 'Soft Sand', 'Classic Slate'],
    inStock: true,
    featured: true
  },
  {
    id: 'prod-11',
    name: 'OmniMagnetic Carbon Fiber Key Organizer',
    price: 3600,
    rating: 4.6,
    reviewCount: 228,
    description: 'Ditch the pocket rattle. Holds up to 8 house keys in a slim carbon fiber frame with custom solid brass tension bolts and integrated deep-carry pocket clip.',
    category: 'Accessories',
    images: [
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Body Material': '3K Matte Twill Carbon Fiber',
      'Key Capacity': 'Up to 8 keys',
      'Tools Included': 'Multi-tool bottle opener, phone stand tip'
    },
    colors: ['Forged Carbon', 'Gold Weave'],
    inStock: true,
    featured: false,
    stock: 1
  },
  {
    id: 'prod-12',
    name: 'AuraGlow Silk Liquid Illuminator',
    price: 3300,
    rating: 4.7,
    reviewCount: 97,
    description: 'Achieve an elegant, seamless, candle-lit radiance. Infused with organic rosehip seed oil and botanical squalane, this weightless fluid blends instantly into skin or foundation.',
    category: 'Makeup',
    images: [
      'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Coverage': 'Sheer, custom buildable shine',
      'Finish': 'Hydrated dewy finish',
      'Volume': '30ml / 1.0 fl. oz',
      'Clean Formulated': 'Vegan, cruelty-free, silicone-free'
    },
    colors: ['Champagne Dew', 'Rose Quartz Glow', 'Bronze Hour'],
    inStock: true,
    featured: true
  },
  {
    id: 'prod-13',
    name: 'RevitaHydra Overnight Moisture Matrix',
    price: 5400,
    rating: 4.9,
    reviewCount: 144,
    description: 'Wake up with deep plumped, luminous skin. A premium night moisture recovery cream featuring multi-molecular hyaluronic acid, micro-encapsulated ceramides, and fermented red algae extracts.',
    category: 'Skin Care',
    images: [
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Target Concerns': 'Dryness, texture, loss of firmness',
      'Active Ingredients': '3% Ceramide Complex, 1.5% Hyaluronic Acid',
      'Texture': 'Rich whip soufflé'
    },
    colors: ['Unscented Original', 'Gentle Lavender'],
    inStock: true,
    featured: true
  },
  {
    id: 'prod-14',
    name: 'Zenith Noise-Canceling Desk Speaker',
    price: 18500,
    rating: 4.7,
    reviewCount: 52,
    description: 'Crystal clear audio for your workspace. Compact, stylish, with built-in voice isolation microphones for premium conferencing.',
    category: 'Electronics',
    images: [
      'https://images.unsplash.com/photo-1545454675-3531b5431be5?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1589256445768-45915d314846?auto=format&fit=crop&q=80&w=600'
    ],
    specs: {
      'Driver': 'Full-range 3-inch driver',
      'Connectivity': 'Bluetooth 5.2, USB-C, AUX',
      'Microphone': 'Integrated beamforming mic array',
      'Power': 'USB-C Powered'
    },
    colors: ['Matte Black', 'Metallic Silver'],
    inStock: true,
    featured: false,
    stock: 3
  },
  {
    id: 'prod-15',
    name: 'Mini Torch Portable – Super-Bright 3 LED Flashlight With Batteries',
    price: 90,
    rating: 4.5,
    reviewCount: 43,
    description: 'Compact, super-bright 3 LED flashlight. Includes batteries.',
    category: 'Electronics',
    images: [
      '"C:\Users\praveen\Downloads\WhatsApp Image 2026-07-02 at 9.19.06 PM.jpeg"'
    ],
    specs: {
      'LEDs': '3',
      'Battery': 'Included',
      'Portable': 'Yes'
    },
    colors: ['Black'],
    inStock: true,
    featured: true,
    stock: 1
  }
];

export const CATEGORIES = [
  'All', 
  'Electronics', 
  'Tech Gadgets', 
  'Bags', 
  'Home & Office',
  'Kids Wear',
  'Home Needs',
  'Men Fashion',
  'Women Fashion',
  'Accessories',
  'Makeup',
  'Skin Care'
];

export const PROMO_CODES: { [code: string]: number } = {
  'WELCOME10': 10,  // 10% Off
  'LUXE20': 20,     // 20% Off
  'SAVEMORE': 15,   // 15% Off
};
