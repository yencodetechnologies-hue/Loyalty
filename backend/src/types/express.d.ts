import { Types } from "mongoose";

export type Role = "super_admin" | "shop_owner" | "shop_staff" | "customer";

export interface AuthUser {
  id: string;
  role: Role;
  shopId?: string;
  status: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthUser;
      shopId?: Types.ObjectId | string;
    }
  }
}

export {};
