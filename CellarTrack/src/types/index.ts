// ============================================================
// CellarTrack - Type Definitions
// ============================================================

export type UserRole = 'admin' | 'staff';
export type UserStatus = 'active' | 'readonly' | 'deleted';
export type ProductType = 'Wine' | 'Liquor' | 'Beer' | 'Other';
export type ActionType = 'check_in' | 'check_out' | 'transfer' | 'bulk_update';
export type SessionStatus = 'in_progress' | 'completed';
export type LocationCountStatus = 'pending' | 'complete';
export type SubscriptionPlatform = 'apple' | 'google';
export type SubscriptionStatus = 'active' | 'lapsed' | 'cancelled';

export interface Business {
  id: string;
  name: string;
  created_at: string;
}

export interface User {
  id: string;
  business_id: string;
  email: string;
  role: UserRole;
  name: string;
  status: UserStatus;
  created_at?: string;
}

export interface Location {
  id: string;
  business_id: string;
  name: string;
  description?: string;
}

export interface Product {
  id: string;
  business_id: string;
  name: string;
  type: ProductType;
  category: string;
  size: string;
  cost_price: number;
  sale_price: number;
  distributor?: string;
  vintage_year?: number;
}

export interface Barcode {
  id: string;
  product_id: string;
  barcode_value: string;
}

export interface Stock {
  id: string;
  product_id: string;
  location_id: string;
  quantity: number;
}

export interface Movement {
  id: string;
  business_id: string;
  action_type: ActionType;
  product_id: string;
  from_location_id?: string;
  to_location_id?: string;
  quantity: number;
  user_id: string;
  notes?: string;
  created_at: string;
  // Joined fields
  product?: Product;
  from_location?: Location;
  to_location?: Location;
  user?: User;
}

export interface InventorySession {
  id: string;
  business_id: string;
  name: string;
  status: SessionStatus;
  created_at: string;
  completed_at?: string;
}

export interface SessionLocation {
  id: string;
  session_id: string;
  location_id: string;
  status: LocationCountStatus;
  location?: Location;
}

export interface SessionCount {
  id: string;
  session_id: string;
  location_id: string;
  product_id: string;
  quantity: number;
  product?: Product;
}

export interface Subscription {
  id: string;
  business_id: string;
  platform: SubscriptionPlatform;
  product_id: string;
  status: SubscriptionStatus;
  seat_count: number;
  current_period_end: string;
  created_at: string;
  updated_at: string;
}

// Extended types with joined data
export interface ProductWithStock extends Product {
  total_quantity: number;
  total_value: number;
  barcodes?: Barcode[];
  stock_by_location?: StockByLocation[];
}

export interface StockByLocation {
  location_id: string;
  location_name: string;
  quantity: number;
}

export interface SessionWithDetails extends InventorySession {
  total_items: number;
  total_value: number;
  locations_count: number;
  locations_completed: number;
}

export interface VarianceReport {
  product: Product;
  expected_quantity: number;
  actual_quantity: number;
  variance: number;
  variance_value: number;
}
