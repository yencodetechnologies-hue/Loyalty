export type Role = "super_admin" | "shop_owner" | "shop_staff" | "customer";

export interface AuthUser {
  id: string;
  name: string;
  email?: string;
  mobile?: string;
  role: Role;
  shopId?: string;
  status: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}
