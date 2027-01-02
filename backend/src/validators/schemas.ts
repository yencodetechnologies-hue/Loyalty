
import { z } from "zod";

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid id");
const shopLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const shopRegisterSchema = z.object({
  name: z.string().min(2).max(160),
  ownerName: z.string().min(2).max(120),
  mobile: z.string().min(8).max(16),
  email: z.string().email(),
  password: z.string().min(8),
  category: z.string().min(2),
  address: z.string().min(3),
  city: z.string().min(2).optional().or(z.literal("")),
  state: z.string().min(2).optional().or(z.literal("")),
  country: z.string().min(2).default("India"),
  location: shopLocationSchema.optional(),
  description: z.string().max(2000).optional(),
});

export const shopLoginSchema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(6),
});

export const customerPasswordLoginSchema = z.object({
  identifier: z.string().min(3, "Enter your email or mobile number"),
  password: z.string().min(6, "Password must contain at least 6 characters"),
});

export const forgotPasswordSchema = z.object({
  role: z.enum(["customer", "shop", "admin"]),
  identifier: z.string().trim().min(3).max(150),
});

export const resetPasswordSchema = forgotPasswordSchema.extend({
  otp: z.string().trim().length(6),
  password: z.string().min(8).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

export const logoutSchema = z.object({
  refreshToken: z.string().optional(),
});

export const registerCustomerSchema = z.object({
  fullName: z.string().min(2).max(120),
  mobile: z.string().min(8).max(16),
  email: z.string().email().optional().or(z.literal("")),
  password: z.string().min(6).optional(),
});

export const sendOtpSchema = z.object({
  mobile: z.string().min(8).max(16),
  purpose: z.enum(["login", "register", "change_mobile"]).default("login"),
});

export const verifyOtpSchema = z.object({
  mobile: z.string().min(8).max(16),
  otp: z.string().min(4).max(8),
  purpose: z.enum(["login", "register", "change_mobile"]).default("login"),
});

export const acceptInviteSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8),
});

export const shopCreateSchema = z.object({
  name: z.string().min(2).max(160),
  ownerName: z.string().min(2),
  mobile: z.string().min(8).max(16),
  email: z.string().email(),
  password: z.string().min(8).optional(),
  category: z.string().min(2),
  address: z.string().min(3),
  city: z.string().min(2),
  state: z.string().min(2),
  country: z.string().min(2).default("India"),
  location: shopLocationSchema.optional(),
  description: z.string().max(2000).optional(),
  status: z.enum(["active", "inactive", "pending"]).optional(),
  logo: z.string().optional(),
});

export const shopUpdateSchema = shopCreateSchema.partial().extend({
  status: z.enum(["active", "inactive", "pending", "rejected"]).optional(),
});

export const shopProfileSchema = z.object({
  name: z.string().min(2).max(160).optional(),
  ownerName: z.string().min(2).optional(),
  mobile: z.string().min(8).max(16).optional(),
  email: z.string().email().optional(),
  category: z.string().min(2).optional(),
  address: z.string().min(3).optional(),
  city: z.string().min(2).optional(),
  state: z.string().min(2).optional(),
  country: z.string().min(2).optional(),
  location: shopLocationSchema.optional(),
  description: z.string().max(2000).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  openingHours: z
    .array(
      z.object({
        day: z.string(),
        open: z.string(),
        close: z.string(),
        closed: z.boolean().default(false),
      })
    )
    .optional(),
});

export const offerSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(2000).optional().default(""),
  rewardType: z.enum(["stamps", "spend"]).default("stamps"),
  requiredStamps: z.coerce.number().int().min(1).max(100).default(5),
  spendThreshold: z.coerce.number().min(0).default(0),
  rewardDescription: z.string().min(2),
  rewardQuantity: z.coerce.number().int().min(1).default(1),
  startDate: z.coerce.date(),
  expiryDate: z.coerce.date(),
  maxRedemptions: z.coerce.number().int().min(1).optional(),
  terms: z.string().optional().default(""),
  status: z.enum(["draft", "active", "inactive"]).default("active"),
  repeatable: z.boolean().optional().default(true),
});

export const offerUpdateSchema = offerSchema.partial();

export const qrVerifySchema = z.object({
  token: z.string().min(10).optional(),
  accessCode: z.string().length(10).regex(/^[2-9A-HJ-NP-Z]+$/i).optional(),
}).refine((value) => Boolean(value.token) !== Boolean(value.accessCode), {
  message: "Provide either a QR token or an access code",
});

export const qrGenerateSchema = z
  .object({ offerId: objectId.optional() })
  .default({});

export const awardSchema = z.object({
  scanTicket: z.string().min(10),
  offerId: objectId,
  confirmed: z.boolean(),
  purchaseAmount: z.coerce.number().optional(),
  currentStamps: z.number().optional(),
});

export const redeemSchema = z.object({
  scanTicket: z.string().min(10),
  rewardId: objectId.optional(),
  offerId: objectId.optional(),
  confirmed: z.boolean(),
});

export const adjustSchema = z.object({
  stamps: z.coerce.number().int().min(0),
  reason: z.string().min(3).max(300),
});

// Global platform settings - used by Super Admin.
export const settingsSchema = z.object({
  brandName: z.string().min(2).optional(),
  supportEmail: z.string().email().optional(),
  supportPhone: z.string().optional(),
  qrTtlSeconds: z.coerce.number().int().min(15).max(300).optional(),
  maintenanceMode: z.boolean().optional(),
  defaultCountry: z.string().optional(),
});

// Individual shop settings.
export const shopSettingsSchema = z
  .object({
    openingHours: z
      .array(
        z.object({
          day: z.string(),
          open: z.string(),
          close: z.string(),
          closed: z.boolean().default(false),
        })
      )
      .optional(),

    settings: z
      .object({
        notifications: z
          .object({
            newCustomer: z.boolean().optional(),
            rewardRedeemed: z.boolean().optional(),
            offerExpiry: z.boolean().optional(),
            dailySummary: z.boolean().optional(),
          })
          .optional(),

        loyalty: z
          .object({
            requirePurchaseConfirmation: z.boolean().optional(),
            allowRewardRedemption: z.boolean().optional(),
            showRewardDetailsToStaff: z.boolean().optional(),
            autoResetAfterRedemption: z.boolean().optional(),
            minimumPurchaseAmount: z.coerce.number().min(0).optional(),
          })
          .optional(),

        qr: z
          .object({
            tokenValidityMinutes: z.coerce
              .number()
              .int()
              .min(1)
              .max(60)
              .optional(),
          })
          .optional(),
      })
      .optional(),
  })
  .refine(
    (data) =>
      data.openingHours !== undefined ||
      data.settings?.notifications !== undefined ||
      data.settings?.loyalty !== undefined ||
      data.settings?.qr !== undefined,
    {
      message: "At least one shop setting must be provided",
    }
  );

export const planSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().default(""),
  priceMonthly: z.coerce.number().min(0).default(0),
  trialDays: z.coerce.number().int().min(0).max(365).default(0),
  currency: z.string().default("INR"),
  features: z.array(z.string()).default([]),
  entitlements: z.array(z.enum(["staff_management", "report_exports", "offer_images"])).default([]),
  active: z.boolean().default(true),
});

export const subscriptionCheckoutSchema = z.object({
  planId: objectId,
});

export const subscriptionAssignSchema = z.object({
  shopId: objectId,
  planId: objectId,
  durationMonths: z.coerce.number().int().min(1).max(24).default(1),
});

export const subscriptionVerifySchema = z
  .object({
    paymentId: z.string().min(5),
    orderId: z.string().min(5).optional(),
    subscriptionId: z.string().min(5).optional(),
    signature: z.string().min(20),
  })
  .refine((value) => Boolean(value.orderId) !== Boolean(value.subscriptionId), {
    message: "Provide either a Razorpay order ID or subscription ID.",
  });

export const subscriptionPaymentFailureSchema = z.object({
  orderId: z.string().min(5),
  paymentId: z.string().min(5).optional(),
  status: z.enum(["failed", "cancelled"]),
  reason: z.string().max(500).optional(),
});

export const customerUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  status: z.enum(["active", "inactive", "pending", "deletion_requested"]).optional(),
  email: z.string().email().optional(),
});

export const shopCustomerStatusSchema = z.object({
  status: z.enum(["active", "inactive"]),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  city: z.string().trim().max(100).optional().or(z.literal("")),
  birthday: z.string().optional().or(z.literal("")),
});

export const customerSettingsSchema = z.object({
  notificationSettings: z
    .object({
      offers: z.boolean().optional(),
      stamps: z.boolean().optional(),
      rewards: z.boolean().optional(),
      expiry: z.boolean().optional(),
    })
    .optional(),
  privacySettings: z
    .object({
      showNameToShops: z.boolean().optional(),
      marketing: z.boolean().optional(),
    })
    .optional(),
});

export const deviceTokenSchema = z.object({
  token: z.string().min(8),
});

export const staffSchema = z.object({
  name: z.string().min(2),
  mobile: z.string().min(8),
  email: z.string().email(),
  password: z.string().min(8),
  staffRole: z.enum(["manager", "cashier", "custom"]).optional(),
  permissions: z
    .array(z.enum(["scan", "add_stamps", "redeem", "view_customers", "view_transactions", "manage_offers", "view_reports"]))
    .optional(),
});

// Staff permissions and account status update.
export const staffUpdateSchema = z
  .object({
    name: z.string().min(2).optional(),
    mobile: z.string().min(8).optional(),
    email: z.string().email().optional(),
    password: z.string().min(8).optional(),
    staffRole: z.enum(["manager", "cashier", "custom"]).optional(),
    permissions: z
      .array(
        z.enum([
          "scan",
          "add_stamps",
          "redeem",
          "view_customers",
          "view_transactions",
          "manage_offers",
          "view_reports",
        ])
      )
      .optional(),

    status: z.enum(["active", "inactive"]).optional(),
  })
  .refine(
    (data) =>
      data.permissions !== undefined ||
      data.status !== undefined ||
      data.name !== undefined ||
      data.mobile !== undefined ||
      data.email !== undefined ||
      data.password !== undefined ||
      data.staffRole !== undefined,
    {
      message: "At least one staff field must be provided",
    }
  );

export const changeMobileSchema = z.object({
  mobile: z.string().min(8).max(16),
});

export const changeMobileVerifySchema = z.object({
  mobile: z.string().min(8).max(16),
  otp: z.string().min(4).max(8),
});

export const rejectSchema = z.object({
  reason: z.string().max(300).optional(),
});
