export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageBase64: string;
  isAvailable: boolean;
  category: string;
  addons: string[];
  complementaryItems: string[];
  createdAt?: string;
  updatedAt?: string | null;
}

export interface ProductPayload {
  name: string;
  description: string;
  price: number;
  imageBase64: string;
  isAvailable: boolean;
  category: string;
  addons: string[];
  complementaryItems: string[];
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  price: number;
  discountPercentage: number;
  imageBase64: string;
  addons: string[];
  complementaryItems: string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string | null;
}

export interface OfferPayload {
  title: string;
  description: string;
  price: number;
  discountPercentage: number;
  imageBase64: string;
  addons: string[];
  complementaryItems: string[];
  isActive: boolean;
}

export interface Addon {
  id: number;
  name: string;
  price: number;
  isActive: boolean;
}

export interface GalleryImage {
  id: string;
  caption: string;
  imageBase64: string;
  displayOrder: number;
  createdAt?: string;
}

export interface WishPoster {
  id: string;
  title: string;
  targetDate: string;
  imageBase64: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string | null;
}

export interface WishPosterPayload {
  title: string;
  targetDate: string;
  imageBase64: string;
  isActive: boolean;
}

export interface DashboardSummary {
  totalProducts: number;
  availableProducts: number;
  activeOffers: number;
  totalGalleryImages: number;
  activeWishes: number;
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  todayOrdersCount: number;
}
