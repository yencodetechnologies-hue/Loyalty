
import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import {
  authenticate,
  authorize,
  requireShopScope,
  requireStaffPermission,
} from "../middleware/auth";
import { validate } from "../middleware/validate";
import { upload } from "../middleware/upload";
import { asyncHandler } from "../utils/asyncHandler";
import * as auth from "../controllers/authController";
import * as admin from "../controllers/adminController";
import * as shop from "../controllers/shopController";
import * as customer from "../controllers/customerController";
import * as loyalty from "../controllers/loyaltyController";
import * as subscription from "../controllers/subscriptionController";
import * as schemas from "../validators/schemas";
import { env } from "../config/env";
import { AdminSettings } from "../models/AdminSettings";
import { requireShopEntitlement } from "../middleware/shopEntitlement";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 1000 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: "Too many requests",
      code: "RATE_LIMIT",
    },
  },
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 1000 : 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: "Too many OTP requests",
      code: "RATE_LIMIT",
    },
  },
});

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

router.post(
  "/auth/admin/login",
  authLimiter,
  validate(schemas.adminLoginSchema),
  asyncHandler(auth.adminLogin)
);

router.post(
  "/auth/forgot-password",
  otpLimiter,
  validate(schemas.forgotPasswordSchema),
  asyncHandler(auth.forgotPassword),
);

router.post(
  "/auth/reset-password",
  authLimiter,
  validate(schemas.resetPasswordSchema),
  asyncHandler(auth.resetPassword),
);

router.post(
  "/auth/shop/login",
  authLimiter,
  validate(schemas.shopLoginSchema),
  asyncHandler(auth.shopLogin)
);

router.post(
  "/auth/shop/register",
  authLimiter,
  validate(schemas.shopRegisterSchema),
  asyncHandler(auth.shopRegister)
);

router.post(
  "/auth/shop/accept-invite",
  authLimiter,
  validate(schemas.acceptInviteSchema),
  asyncHandler(auth.acceptInvite)
);

router.post(
  "/auth/customer/register",
  authLimiter,
  upload.single("profilePicture"),
  validate(schemas.registerCustomerSchema),
  asyncHandler(auth.customerRegister)
);

router.post(
  "/auth/customer/send-otp",
  otpLimiter,
  validate(schemas.sendOtpSchema),
  asyncHandler(auth.sendCustomerOtp)
);

router.post(
  "/auth/customer/verify-otp",
  authLimiter,
  validate(schemas.verifyOtpSchema),
  asyncHandler(auth.verifyCustomerOtp)
);

router.post(
  "/auth/customer/login-password",
  authLimiter,
  validate(schemas.customerPasswordLoginSchema),
  asyncHandler(auth.customerPasswordLogin)
);

router.post(
  "/auth/refresh-token",
  validate(schemas.refreshSchema),
  asyncHandler(auth.refreshToken)
);

router.post(
  "/auth/logout",
  authenticate,
  validate(schemas.logoutSchema),
  asyncHandler(auth.logout)
);

// ==========================================
// SUPER ADMIN ROUTES
// ==========================================

const adminRouter = Router();

adminRouter.use(authenticate, authorize("super_admin"));

adminRouter.get("/dashboard", asyncHandler(admin.dashboard));
adminRouter.get("/shops", asyncHandler(admin.listShops));

adminRouter.post(
  "/shops",
  upload.single("logo"),
  validate(schemas.shopCreateSchema),
  asyncHandler(admin.createShop)
);

adminRouter.get("/shops/:id", asyncHandler(admin.getShop));

adminRouter.put(
  "/shops/:id",
  upload.single("logo"),
  validate(schemas.shopUpdateSchema),
  asyncHandler(admin.updateShop)
);

adminRouter.delete("/shops/:id", asyncHandler(admin.deleteShop));
adminRouter.post("/shops/:id/approve", asyncHandler(admin.approveShop));

adminRouter.post(
  "/shops/:id/reject",
  validate(schemas.rejectSchema),
  asyncHandler(admin.rejectShop)
);

adminRouter.get("/owners", asyncHandler(admin.listOwners));
adminRouter.get("/customers", asyncHandler(admin.listCustomers));

adminRouter.put(
  "/customers/:id",
  validate(schemas.customerUpdateSchema),
  asyncHandler(admin.updateCustomer)
);

adminRouter.get("/transactions", asyncHandler(admin.listTransactions));
adminRouter.get("/qr-activity", asyncHandler(admin.qrActivity));
adminRouter.get("/rewards", asyncHandler(admin.listRewards));
adminRouter.get("/redemptions", asyncHandler(admin.listRedemptions));

adminRouter.get("/reports", asyncHandler(admin.reports));
adminRouter.get("/reports/export", asyncHandler(admin.exportReports));

adminRouter.get("/settings", asyncHandler(admin.getSettings));

adminRouter.put(
  "/settings",
  validate(schemas.settingsSchema),
  asyncHandler(admin.updateSettings)
);

adminRouter.get("/plans", asyncHandler(admin.listPlans));
adminRouter.get("/subscriptions", asyncHandler(admin.listSubscriptions));
adminRouter.post(
  "/subscriptions/assign",
  validate(schemas.subscriptionAssignSchema),
  asyncHandler(admin.assignSubscription)
);

adminRouter.post(
  "/plans",
  validate(schemas.planSchema),
  asyncHandler(admin.createPlan)
);

adminRouter.put(
  "/plans/:id",
  validate(schemas.planSchema.partial()),
  asyncHandler(admin.updatePlan)
);
adminRouter.delete("/plans/:id", asyncHandler(admin.deletePlan));

adminRouter.get("/audit-logs", asyncHandler(admin.auditLogs));

adminRouter.get("/notifications", asyncHandler(admin.listNotifications));
adminRouter.post(
  "/notifications/:id/read",
  asyncHandler(admin.markNotificationRead)
);
adminRouter.post(
  "/notifications/read-all",
  asyncHandler(admin.markAllNotificationsRead)
);

router.use("/admin", adminRouter);

// ==========================================
// SHOP OWNER / STAFF ROUTES
// ==========================================

const shopRouter = Router();

shopRouter.use(
  authenticate,
  authorize("shop_owner", "shop_staff"),
  requireShopScope
);

shopRouter.get("/dashboard", asyncHandler(shop.dashboard));

shopRouter.get("/notifications", asyncHandler(shop.listNotifications));
shopRouter.post(
  "/notifications/:id/read",
  asyncHandler(shop.markNotificationRead)
);
shopRouter.post(
  "/notifications/read-all",
  asyncHandler(shop.markAllNotificationsRead)
);

// SHOP PROFILE

shopRouter.get("/profile", asyncHandler(shop.getProfile));

shopRouter.put(
  "/profile",
  authorize("shop_owner"),
  validate(schemas.shopProfileSchema),
  asyncHandler(shop.updateProfile)
);

shopRouter.post(
  "/logo",
  authorize("shop_owner"),
  upload.single("logo"),
  asyncHandler(shop.uploadLogo)
);

// OFFERS

shopRouter.get(
  "/offers",
  requireStaffPermission("manage_offers"),
  asyncHandler(shop.listOffers)
);

shopRouter.post(
  "/offers",
  requireStaffPermission("manage_offers"),
  upload.single("image"),
  requireShopEntitlement("offer_images", true),
  validate(schemas.offerSchema),
  asyncHandler(shop.createOffer)
);

shopRouter.get(
  "/offers/:id",
  requireStaffPermission("manage_offers"),
  asyncHandler(shop.getOffer)
);

shopRouter.put(
  "/offers/:id",
  requireStaffPermission("manage_offers"),
  upload.single("image"),
  requireShopEntitlement("offer_images", true),
  validate(schemas.offerUpdateSchema),
  asyncHandler(shop.updateOffer)
);

shopRouter.delete(
  "/offers/:id",
  requireStaffPermission("manage_offers"),
  asyncHandler(shop.deleteOffer)
);

shopRouter.post(
  "/offers/:id/image",
  requireStaffPermission("manage_offers"),
  upload.single("image"),
  requireShopEntitlement("offer_images", true),
  asyncHandler(shop.uploadOfferImage)
);

// CUSTOMERS AND LOYALTY CARDS

shopRouter.get(
  "/customers",
  requireStaffPermission("view_customers"),
  asyncHandler(shop.listCustomers)
);

shopRouter.put(
  "/customers/:id/status",
  authorize("shop_owner"),
  validate(schemas.shopCustomerStatusSchema),
  asyncHandler(shop.setCustomerStatus)
);

shopRouter.get(
  "/loyalty-cards",
  requireStaffPermission("view_customers"),
  asyncHandler(shop.listCards)
);

shopRouter.post(
  "/loyalty-cards/:id/adjust",
  authorize("shop_owner"),
  validate(schemas.adjustSchema),
  asyncHandler(shop.adjustCard)
);

// TRANSACTIONS AND REPORTS

shopRouter.get(
  "/transactions",
  requireStaffPermission("view_transactions"),
  asyncHandler(shop.listTransactions)
);

shopRouter.get(
  "/redemptions",
  requireStaffPermission("view_transactions"),
  asyncHandler(shop.listRedemptions)
);

shopRouter.get(
  "/qr-activity",
  requireStaffPermission("view_transactions"),
  asyncHandler(shop.qrActivity)
);

shopRouter.get(
  "/reports",
  requireStaffPermission("view_reports"),
  asyncHandler(shop.reports)
);

shopRouter.get(
  "/reports/export",
  requireStaffPermission("view_reports"),
  asyncHandler(shop.exportReports)
);

// STAFF MANAGEMENT

shopRouter.get(
  "/staff",
  authorize("shop_owner"),
  requireShopEntitlement("staff_management"),
  asyncHandler(shop.listStaff)
);

shopRouter.post(
  "/staff",
  authorize("shop_owner"),
  requireShopEntitlement("staff_management"),
  validate(schemas.staffSchema),
  asyncHandler(shop.createStaff)
);

shopRouter.delete(
  "/staff/:id",
  authorize("shop_owner"),
  requireShopEntitlement("staff_management"),
  asyncHandler(shop.deleteStaff)
);

shopRouter.put(
  "/staff/:id",
  authorize("shop_owner"),
  requireShopEntitlement("staff_management"),
  validate(schemas.staffUpdateSchema),
  asyncHandler(shop.updateStaff)
);

// SHOP SETTINGS

shopRouter.get(
  "/settings",
  authorize("shop_owner"),
  asyncHandler(shop.getSettings)
);

shopRouter.put(
  "/settings",
  authorize("shop_owner"),
  validate(schemas.shopSettingsSchema),
  asyncHandler(shop.updateSettings)
);

shopRouter.post(
  "/settings/qr/regenerate",
  authorize("shop_owner"),
  asyncHandler(shop.regenerateShopCode)
);

// ==========================================
// SHOP SUBSCRIPTIONS
// ==========================================

shopRouter.get(
  "/subscription",
  authorize("shop_owner"),
  asyncHandler(subscription.getShopSubscription),
);
shopRouter.post(
  "/subscription/checkout",
  authorize("shop_owner"),
  validate(schemas.subscriptionCheckoutSchema),
  asyncHandler(subscription.createCheckout),
);
shopRouter.post(
  "/subscription/verify",
  authorize("shop_owner"),
  validate(schemas.subscriptionVerifySchema),
  asyncHandler(subscription.verifyCheckout),
);
shopRouter.post(
  "/subscription/payment-failure",
  authorize("shop_owner"),
  validate(schemas.subscriptionPaymentFailureSchema),
  asyncHandler(subscription.markPaymentFailure),
);
shopRouter.get(
  "/subscription/transactions",
  authorize("shop_owner"),
  asyncHandler(subscription.listTransactions),
);
shopRouter.get(
  "/subscription/transactions/:id/invoice",
  authorize("shop_owner"),
  asyncHandler(subscription.downloadInvoice),
);
shopRouter.post(
  "/subscription/cancel",
  authorize("shop_owner"),
  asyncHandler(subscription.cancelSubscription),
);

router.post(
  "/payments/razorpay/webhook",
  asyncHandler(subscription.razorpayWebhook),
);

router.use("/shop", shopRouter);

// ==========================================
// LOYALTY / QR ROUTES
// ==========================================

router.post(
  "/qr/generate",
  authenticate,
  authorize("customer"),
  validate(schemas.qrGenerateSchema),
  asyncHandler(loyalty.generate)
);

router.post(
  "/qr/verify",
  authenticate,
  authorize("shop_owner", "shop_staff"),
  requireShopScope,
  requireStaffPermission("scan"),
  validate(schemas.qrVerifySchema),
  asyncHandler(loyalty.verify)
);

router.post(
  "/loyalty/award-stamp",
  authenticate,
  authorize("shop_owner", "shop_staff"),
  requireShopScope,
  requireStaffPermission("add_stamps"),
  validate(schemas.awardSchema),
  asyncHandler(loyalty.award)
);

router.post(
  "/loyalty/redeem-reward",
  authenticate,
  authorize("shop_owner", "shop_staff"),
  requireShopScope,
  requireStaffPermission("redeem"),
  validate(schemas.redeemSchema),
  asyncHandler(loyalty.redeem)
);

router.get(
  "/loyalty/my-cards",
  authenticate,
  authorize("customer"),
  asyncHandler(customer.myCards)
);

router.get(
  "/loyalty/my-cards/:id",
  authenticate,
  authorize("customer"),
  asyncHandler(customer.cardHistory)
);

router.get(
  "/loyalty/history",
  authenticate,
  authorize("customer"),
  asyncHandler(customer.history)
);

router.get(
  "/loyalty/my-rewards",
  authenticate,
  authorize("customer"),
  asyncHandler(customer.myRewards)
);

// ==========================================
// CUSTOMER ROUTES
// ==========================================

const customerRouter = Router();

customerRouter.use(authenticate, authorize("customer"));

customerRouter.get("/home", asyncHandler(customer.home));
customerRouter.get("/shops", asyncHandler(customer.listShops));
customerRouter.get("/shops/code/:code", asyncHandler(customer.getShopByCode));
customerRouter.get("/shops/:id", asyncHandler(customer.getShop));
customerRouter.post("/offers/:id/activate", asyncHandler(customer.activateOffer));
customerRouter.get("/profile", asyncHandler(customer.getProfile));

customerRouter.put(
  "/profile",
  upload.single("profilePicture"),
  validate(schemas.profileSchema),
  asyncHandler(customer.updateProfile)
);

customerRouter.put(
  "/settings",
  validate(schemas.customerSettingsSchema),
  asyncHandler(customer.updateSettings)
);

customerRouter.post(
  "/mobile/send-otp",
  otpLimiter,
  validate(schemas.changeMobileSchema),
  asyncHandler(customer.sendChangeMobileOtp)
);

customerRouter.post(
  "/mobile/verify",
  validate(schemas.changeMobileVerifySchema),
  asyncHandler(customer.verifyChangeMobile)
);

customerRouter.post(
  "/delete-request",
  asyncHandler(customer.requestDeletion)
);

customerRouter.post(
  "/device-token",
  validate(schemas.deviceTokenSchema),
  asyncHandler(customer.saveDeviceToken)
);

// CUSTOMER NOTIFICATIONS

customerRouter.get(
  "/notifications",
  asyncHandler(customer.listNotifications)
);

customerRouter.post(
  "/notifications/:id/read",
  asyncHandler(customer.markNotificationRead)
);

customerRouter.post(
  "/notifications/read-all",
  asyncHandler(customer.markAllNotificationsRead)
);

customerRouter.delete(
  "/notifications/:id",
  asyncHandler(customer.deleteNotification)
);

router.use("/customer", customerRouter);

// ==========================================
// CONTACT ROUTE
// ==========================================

const contactSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(150),
    business: z.string().trim().max(150).optional().or(z.literal("")),
    subject: z.string().trim().min(2).max(120),
    message: z.string().trim().min(5).max(2000),
  }),
});

router.post(
  "/contact",
  authLimiter,
  validate(contactSchema),
  asyncHandler(async (req, res) => {
    const { name, email, business, subject, message } = req.body;
    const settings = await AdminSettings.findOne({ key: "platform" }).lean();
    const supportEmail = settings?.supportEmail?.trim() ?? "";
    const supportPhone = settings?.supportPhone?.trim() ?? "";
    const inquiryText = [
      `Contact inquiry: ${subject}`,
      `Name: ${name}`,
      `Email: ${email}`,
      business ? `Business: ${business}` : "",
      "",
      message,
    ].filter(Boolean).join("\n");

    let emailStatus: "sent" | "ready" | "failed" | "unavailable" = "unavailable";
    if (supportEmail && env.resendApiKey && env.contactEmailFrom) {
      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: env.contactEmailFrom,
            to: [supportEmail],
            reply_to: email,
            subject: `[Contact] ${subject}`,
            text: inquiryText,
          }),
        });
        emailStatus = response.ok ? "sent" : "failed";
      } catch {
        emailStatus = "failed";
      }
    } else if (supportEmail) {
      emailStatus = "ready";
    }

    let whatsappStatus: "sent" | "ready" | "failed" | "unavailable" = "unavailable";
    if (supportPhone && env.twilioAccountSid && env.twilioAuthToken && env.twilioWhatsappFrom) {
      try {
        const normalizeWhatsAppAddress = (number: string) => {
          const digits = number.replace(/\D/g, "");
          return `whatsapp:+${digits}`;
        };
        const body = new URLSearchParams({
          From: normalizeWhatsAppAddress(env.twilioWhatsappFrom),
          To: normalizeWhatsAppAddress(supportPhone),
          Body: inquiryText,
        });
        const authHeader = Buffer.from(
          `${env.twilioAccountSid}:${env.twilioAuthToken}`,
        ).toString("base64");
        const response = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${env.twilioAccountSid}/Messages.json`,
          {
            method: "POST",
            headers: {
              Authorization: `Basic ${authHeader}`,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body,
          },
        );
        whatsappStatus = response.ok ? "sent" : "failed";
      } catch {
        whatsappStatus = "failed";
      }
    } else if (supportPhone) {
      whatsappStatus = "ready";
    }

    console.info("[contact] New inquiry received", {
      name,
      email,
      business,
      subject,
      length: message.length,
    });

    res.status(201).json({
      success: true,
      data: {
        message:
          "Thank you for reaching out! Our team will get back to you within 24 hours.",
        supportEmail,
        supportPhone,
        emailStatus,
        whatsappStatus,
        emailUrl: supportEmail
          ? `mailto:${encodeURIComponent(supportEmail)}?subject=${encodeURIComponent(`[Contact] ${subject}`)}&body=${encodeURIComponent(inquiryText)}`
          : null,
        whatsappUrl: supportPhone
          ? `https://wa.me/${supportPhone.replace(/\D/g, "")}?text=${encodeURIComponent(inquiryText)}`
          : null,
      },
    });
  })
);

// ==========================================
// HEALTH CHECK
// ==========================================

router.get("/health", (_req, res) => {
  res.json({
    success: true,
    data: {
      status: "ok",
    },
  });
});

export default router;
