export type Role = "ADMIN" | "AUDITOR" | "TECHNICIAN";

export interface User {
  id: number;
  username: string;
  role: Role;
  is_active: boolean;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  status: "IN_STOCK" | "UNLOADED";
  location_code: string;
  loaded_at: string;
  unloaded_at: string | null;
  loaded_by: string | null;
  unloaded_by: string | null;
}

export interface Location {
  id: number;
  code: string;
  column: string;
  row: number;
  is_transfer_point: boolean;
  is_occupied: boolean;
  pallet: Pallet | null;
}

export interface Shuttle {
  id: number;
  identifier: string;
  status: "IDLE" | "BUSY" | "CHARGING" | "OFFLINE";
  battery_percent: number;
  updated_at: string;
}

export interface StockEventRow {
  id: number;
  event_type: "LOAD" | "UNLOAD";
  pallet_number: string;
  item_name: string;
  quantity: number;
  location_code: string;
  user: string | null;
  created_at: string;
}

export interface HistoryPoint {
  date: string;
  occupied: number;
  free: number;
}

export interface Dashboard {
  capacity: number;
  occupied: number;
  free: number;
  occupancy_percent: number;
  total_quantity_in_stock: number;
  history: HistoryPoint[];
  oldest_pallets: Pallet[];
  occupancy_by_row: { row: number; occupied: number; total: number }[];
  recent_events: StockEventRow[];
}

export interface LoginResponse {
  token: string;
  user: User;
}
