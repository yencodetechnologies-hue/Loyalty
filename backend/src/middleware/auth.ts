
import { NextFunction, Request, Response } from "express";
import { User } from "../models/User";
import { Shop } from "../models/Shop";
import { ShopStaff, StaffPermission } from "../models/ShopStaff";
import { forbidden, unauthorized } from "../utils/errors";
import { verifyAccessToken } from "../services/tokens";
import { Role } from "../types/express";

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const header = req.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
      throw unauthorized("Authentication required");
    }

    const payload = verifyAccessToken(header.slice(7));
    const user = await User.findById(payload.sub);

    if (!user) {
      throw unauthorized("Account not found");
    }

    if (user.status === "inactive") {
      throw unauthorized("Account is inactive");
    }

    // Check whether shop staff access is active.
    if (user.role === "shop_staff") {
      if (!user.shopId) {
        throw unauthorized("Staff shop assignment is missing");
      }

      const staff = await ShopStaff.findOne({
        shopId: user.shopId,
        userId: user._id,
        status: "active",
      });

      if (!staff) {
        throw unauthorized("Staff access is inactive");
      }
    }

    req.auth = {
      id: String(user._id),
      role: user.role,
      shopId: user.shopId ? String(user.shopId) : undefined,
      status: user.status,
    };

    next();
  } catch (error) {
    if ((error as { status?: number }).status) {
      return next(error);
    }

    next(unauthorized("Invalid or expired token"));
  }
}

export function authorize(...roles: Role[]) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction
  ) => {
    if (!req.auth) {
      return next(unauthorized());
    }

    if (!roles.includes(req.auth.role)) {
      return next(
        forbidden("You do not have access to this resource")
      );
    }

    next();
  };
}

export function requireStaffPermission(permission: StaffPermission) {
    return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ) => {
    try {
      if (!req.auth) {
        return next(unauthorized());
      }

      // Shop owners automatically have full access.
      if (req.auth.role === "shop_owner") {
        return next();
      }

      if (req.auth.role !== "shop_staff") {
        return next(
          forbidden("You do not have access to this resource")
        );
      }

      if (!req.auth.shopId) {
        return next(forbidden("Shop scope is required"));
      }

      const staff = await ShopStaff.findOne({
        shopId: req.auth.shopId,
        userId: req.auth.id,
        status: "active",
      });

      if (!staff) {
        return next(forbidden("Staff access is inactive"));
      }

      const hasLegacyStampPermission =
        permission === "add_stamps" &&
        staff.permissionsVersion !== 2 &&
        staff.permissions.includes("scan");

      if (!staff.permissions.includes(permission) && !hasLegacyStampPermission) {
        return next(
          forbidden(
            "You do not have permission to perform this action"
          )
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

export async function requireShopScope(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    if (!req.auth?.shopId) {
      return next(forbidden("Shop scope is required"));
    }

    const shop = await Shop.findById(req.auth.shopId);

    if (!shop) {
      return next(forbidden("Shop not found"));
    }

    if (shop.status !== "active") {
      return next(forbidden("Shop is not active"));
    }

    req.shopId = String(shop._id);

    next();
  } catch (error) {
    next(error);
  }
}
