export type UserRole = 'customer' | 'restaurant' | 'rider';

export type OrderStatus =
  | 'PLACED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'RIDER_ASSIGNED'
  | 'ARRIVED_AT_RESTAURANT'
  | 'PICKED_UP'
  | 'DELIVERED';

export type KitchenStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'PREPARING'
  | 'READY';

export type PaymentMethod = 'COD' | 'GCASH' | 'MAYA' | 'CARD';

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

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  isOnline: boolean;
}
