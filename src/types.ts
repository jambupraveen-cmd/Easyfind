export interface Product {
  id: string;
  name: string;
  price: number;
  rating: number;
  reviewCount: number;
  description: string;
  category: string;
  images: string[];
  specs: { [key: string]: string };
  sizes?: string[];
  colors?: string[];
  inStock: boolean;
  featured?: boolean;
  stock?: number;
}

export interface CartItem {
  id: string; // cart item unique id
  product: Product;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  selectedSize?: string;
  selectedColor?: string;
}

export interface SavedCard {
  id: string;
  cardholderName: string;
  number: string; // Masked except last 4 digits
  expiryDate: string;
  brand: 'visa' | 'mastercard' | 'amex' | 'discover' | 'generic' | 'phonepe' | 'gpay' | 'cod';
}

export interface Address {
  id: string;
  name: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  isDefault: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phoneNumber?: string;
  addresses: Address[];
  cards: SavedCard[];
  newsletterSubscribed?: boolean;
}

export type OrderStatus = 'pending' | 'authorized' | 'processing' | 'shipped' | 'delivered';

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  status: OrderStatus;
  shippingAddress: Address;
  paymentMethod: {
    brand: string;
    last4: string;
  };
  createdAt: string;
  estimatedDelivery: string;
  trackingHistory: {
    status: OrderStatus;
    timestamp: string;
    title: string;
    description: string;
  }[];
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  userDisplayName: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt: string;
}

export interface Advertisement {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  color: string;
  badge: string;
  code?: string;
  discount?: string;
}


