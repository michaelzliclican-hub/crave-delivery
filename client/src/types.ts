export type UserRole = 'customer' | 'restaurant' | 'rider';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  isOnline: boolean;
}

export interface CustomizationOption {
  id: string;
  name: string;
  priceDelta: number;
}

export interface CustomizationGroup {
  id: string;
  name: string;
  required: boolean;
  maxSelect: number;
  options: CustomizationOption[];
}

export interface SelectedAddon {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  priceDelta: number;
}

export interface Restaurant {
  id: number;
  ownerId: number;
  name: string;
  slug: string;
  description: string;
  cuisines: string[];
  address: string;
  city: string;
  lat: number;
  lng: number;
  coverImage: string;
  priceForTwo: number;
  deliveryFee: number;
  prepTimeMin: number;
  ratingAvg: number;
  ratingCount: number;
  isOpen: boolean;
  isPromoted: boolean;
}

export interface MenuItem {
  id: number;
  restaurantId: number;
  category: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isVeg: boolean;
  isBestseller: boolean;
  isAvailable: boolean;
  customizationGroups: CustomizationGroup[];
}

export interface ReviewItem {
  id: number;
  customerName: string;
  restaurantRating: number;
  riderRating: number | null;
  comment: string;
  createdAt: string;
}

export interface PromoCode {
  code: string;
  description: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minOrder: number;
  maxDiscount: number;
}

export interface OrderItem {
  id: number;
  menuItemId: number | null;
  name: string;
  unitPrice: number;
  quantity: number;
  selectedAddons: SelectedAddon[];
  lineTotal: number;
}

export interface Order {
  id: number;
  orderCode: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  restaurantId: number;
  restaurantName: string;
  restaurantAddress: string;
  restaurantLat: number;
  restaurantLng: number;
  restaurantCover: string;
  riderId: number | null;
  riderName: string | null;
  riderPhone: string | null;
  status: string;
  kitchenStatus: string;
  rejectionReason: string | null;
  deliveryAddress: string;
  deliveryLat: number;
  deliveryLng: number;
  subtotal: number;
  deliveryFee: number;
  promoCode: string | null;
  discountAmount: number;
  tipAmount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  riderLat: number | null;
  riderLng: number | null;
  estimatedMinutes: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  review: {
    id: number;
    restaurantRating: number;
    riderRating: number | null;
    comment: string;
    createdAt: string;
  } | null;
  // Optional rider-job fields
  distanceKm?: number;
  basePayout?: number;
  totalPayout?: number;
}
