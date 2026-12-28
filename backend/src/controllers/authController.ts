
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/User";
import { Shop } from "../models/Shop";
import { badRequest, unauthorized, conflict } from "../utils/errors";
import { normalizeMobile, sha256 } from "../utils/crypto";
import { createOtp, verifyOtp } from "../services/otp";
import { authPayload } from "../services/authResponse";
import { rotateRefreshToken, revokeRefreshToken } from "../services/tokens";
import { writeAudit } from "../services/audit";
import { env } from "../config/env";

export async function adminLogin(req: Request, res: Response) {
  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);

  let user = await User.findOne({
    email,
    role: "super_admin",
  });

  const databasePasswordMatches = Boolean(
    user?.passwordHash && await bcrypt.compare(password, user.passwordHash),
  );
  const configuredAdminMatches =
    email === env.adminEmail.trim().toLowerCase() && password === env.adminPassword;

  if (!databasePasswordMatches && configuredAdminMatches) {
    if (!user) {
      user = await User.findOne({ role: "super_admin", mobile: env.adminMobile });
    }
    if (user) {
      user.name = env.adminName;
      user.email = email;
      user.status = "active";
      user.passwordHash = await bcrypt.hash(password, 10);
      user.mobileVerified = true;
      user.refreshTokenHashes = [];
      await user.save();
    } else {
      user = await User.create({
        name: env.adminName,
        email,
        mobile: env.adminMobile,
        role: "super_admin",
        status: "active",
        passwordHash: await bcrypt.hash(password, 10),
        mobileVerified: true,
      });
    }
  }

  if (!user?.passwordHash || (!databasePasswordMatches && !configuredAdminMatches)) {
    throw unauthorized("Invalid email or password");
  }

  if (user.status !== "active") {
    throw unauthorized("Account is inactive");
  }

  await writeAudit(req, "auth.admin.login", "User", String(user._id));

  res.json({ success: true, data: await authPayload(user) });
}

function passwordResetUser(role: "customer" | "shop" | "admin", identifier: string) {
  const normalizedIdentifier = identifier.trim();
  const byEmail = normalizedIdentifier.includes("@");
  const contactQuery = byEmail
    ? { email: normalizedIdentifier.toLowerCase() }
    : { mobile: normalizeMobile(normalizedIdentifier) };

  if (role === "admin") {
    return User.findOne({ ...contactQuery, role: "super_admin" });
  }
  if (role === "shop") {
    return User.findOne({ ...contactQuery, role: { $in: ["shop_owner", "shop_staff"] } });
  }
  return User.findOne({ ...contactQuery, role: "customer" });
}

export async function forgotPassword(req: Request, res: Response) {
  const role = req.body.role as "customer" | "shop" | "admin";
  const user = await passwordResetUser(role, String(req.body.identifier));
  let otpData: { expiresIn: number; devOtp?: string } | undefined;

  if (user?.mobile && user.status !== "inactive") {
    otpData = await createOtp(user.mobile, "password_reset", String(user._id));
  }

  res.json({
    success: true,
    data: {
      message: "If an active account matches those details, a reset code has been sent to its registered mobile number.",
      expiresIn: otpData?.expiresIn ?? 300,
      ...(otpData?.devOtp ? { devOtp: otpData.devOtp } : {}),
    },
  });
}

export async function resetPassword(req: Request, res: Response) {
  const role = req.body.role as "customer" | "shop" | "admin";
  const user = await passwordResetUser(role, String(req.body.identifier));
  if (!user?.mobile || user.status === "inactive") {
    throw badRequest("Invalid or expired reset code");
  }

  const challenge = await verifyOtp(user.mobile, "password_reset", String(req.body.otp));
  if (challenge.userId !== String(user._id)) {
    throw badRequest("Invalid or expired reset code");
  }

  user.passwordHash = await bcrypt.hash(String(req.body.password), 10);
  user.refreshTokenHashes = [];
  await user.save();

  res.json({ success: true, data: { message: "Password reset. You can now sign in." } });
}

export async function shopLogin(req: Request, res: Response) {
  const identifier = String(req.body.identifier).trim();
  const password = String(req.body.password);
  const mobile = normalizeMobile(identifier);

  const user = await User.findOne({
    role: { $in: ["shop_owner", "shop_staff"] },
    $or: [{ email: identifier.toLowerCase() }, { mobile }],
  });

  if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
    throw unauthorized("Invalid credentials");
  }

  if (user.status !== "active") {
    throw unauthorized("Account is inactive");
  }

  const shop = user.shopId ? await Shop.findById(user.shopId) : null;

  if (!shop || shop.status !== "active") {
    throw unauthorized("Shop is not active");
  }

  await writeAudit(req, "auth.shop.login", "User", String(user._id), {}, String(shop._id));

  res.json({ success: true, data: await authPayload(user) });
}

// SHOP OWNER SELF REGISTRATION
export async function shopRegister(req: Request, res: Response) {
  const mobile = normalizeMobile(req.body.mobile);
  const email = String(req.body.email).trim().toLowerCase();

  const existingEmail = await User.findOne({ email });

  if (existingEmail) {
    throw conflict("Email is already in use");
  }

  const existingMobile = await User.findOne({
    mobile,
    role: "shop_owner",
  });

  if (existingMobile) {
    throw conflict("A shop owner already uses this mobile number");
  }

  const owner = await User.create({
    name: String(req.body.ownerName).trim(),
    mobile,
    email,
    passwordHash: await bcrypt.hash(req.body.password, 10),
    role: "shop_owner",
    status: "active",
    mobileVerified: false,
  });

  try {
    const shop = await Shop.create({
      name: String(req.body.name).trim(),
      ownerName: String(req.body.ownerName).trim(),
      ownerId: owner._id,
      mobile,
      email,
      category: req.body.category,
      address: req.body.address,
      city: req.body.city || "",
      state: req.body.state || "",
      country: req.body.country || "India",
      location: req.body.location,
      description: req.body.description || "",
      status: "active",
    });

    owner.shopId = shop._id;
    await owner.save();

    await writeAudit(
      req,
      "auth.shop.register",
      "Shop",
      String(shop._id),
      {},
      String(shop._id)
    );

    res.status(201).json({
      success: true,
      message: "Shop registered successfully. You can now log in.",
      data: {
        shopId: String(shop._id),
        ownerId: String(owner._id),
        status: "active",
      },
    });
  } catch (error) {
    await User.findByIdAndDelete(owner._id);
    throw error;
  }
}

export async function customerRegister(req: Request, res: Response) {
  const mobile = normalizeMobile(req.body.mobile);

  const existing = await User.findOne({ mobile, role: "customer" });

  if (existing) {
    throw conflict("An account already exists for this mobile number");
  }

  if (req.body.email) {
    const emailTaken = await User.findOne({
      email: String(req.body.email).toLowerCase(),
    });

    if (emailTaken) {
      throw conflict("Email is already in use");
    }
  }

  const user = await User.create({
    name: req.body.fullName,
    mobile,
    email: req.body.email || undefined,
    passwordHash: req.body.password
      ? await bcrypt.hash(req.body.password, 10)
      : undefined,
    role: "customer",
    status: "active",
    mobileVerified: true,
    profileImage: req.file ? `/uploads/${req.file.filename}` : undefined,
  });

  res.status(201).json({
    success: true,
    data: { userId: String(user._id), status: user.status },
  });
}

export async function sendCustomerOtp(req: Request, res: Response) {
  const mobile = normalizeMobile(req.body.mobile);
  const purpose = req.body.purpose as "login" | "register" | "change_mobile";

  if (purpose === "login") {
    const user = await User.findOne({ mobile, role: "customer" });

    if (!user) {
      throw badRequest("No customer account exists for this mobile number");
    }

    if (user.status === "inactive") {
      throw unauthorized("Account is inactive");
    }
  }

  if (purpose === "register") {
    const user = await User.findOne({
      mobile,
      role: "customer",
      status: "pending",
    });

    if (!user) {
      throw badRequest("Start registration before requesting a registration OTP");
    }
  }

  const otp = await createOtp(mobile, purpose);

  res.json({ success: true, data: otp });
}

export async function verifyCustomerOtp(req: Request, res: Response) {
  const mobile = normalizeMobile(req.body.mobile);
  const purpose = req.body.purpose as "login" | "register" | "change_mobile";

  await verifyOtp(mobile, purpose, String(req.body.otp));

  const user = await User.findOne({ mobile, role: "customer" });

  if (!user) {
    throw badRequest("Customer account not found");
  }

  if (purpose === "register" || !user.mobileVerified) {
    user.mobileVerified = true;

    if (user.status === "pending") {
      user.status = "active";
    }

    await user.save();
  }

  if (user.status === "inactive") {
    throw unauthorized("Account is inactive");
  }

  await writeAudit(req, "auth.customer.otp", "User", String(user._id));

  res.json({ success: true, data: await authPayload(user) });
}

export async function refreshToken(req: Request, res: Response) {
  const rotated = await rotateRefreshToken(req.body.refreshToken);

  res.json({
    success: true,
    data: {
      accessToken: rotated.accessToken,
      refreshToken: rotated.refreshToken,
      user: {
        id: String(rotated.user._id),
        name: rotated.user.name,
        role: rotated.user.role,
        shopId: rotated.user.shopId
          ? String(rotated.user.shopId)
          : undefined,
      },
    },
  });
}

export async function logout(req: Request, res: Response) {
  if (req.auth) {
    await revokeRefreshToken(req.auth.id, req.body.refreshToken);
  }

  res.json({ success: true, data: { loggedOut: true } });
}

export async function acceptInvite(req: Request, res: Response) {
  const hash = sha256(req.body.token);

  const user = await User.findOne({
    inviteTokenHash: hash,
    role: "shop_owner",
  });

  if (
    !user ||
    !user.inviteExpiresAt ||
    user.inviteExpiresAt.getTime() < Date.now()
  ) {
    throw badRequest("Invitation is invalid or expired");
  }

  user.passwordHash = await bcrypt.hash(req.body.password, 10);
  user.inviteTokenHash = undefined;
  user.inviteExpiresAt = undefined;
  user.status = "active";

  await user.save();

  res.json({ success: true, data: await authPayload(user) });
}

// CUSTOMER LOGIN USING EMAIL OR MOBILE
export async function customerPasswordLogin(req: Request, res: Response) {
  const identifier = String(req.body.identifier || "").trim();
  const password = String(req.body.password);

  if (!identifier || !password) {
    throw badRequest("Email or mobile and password are required");
  }

  const user = identifier.includes("@")
    ? await User.findOne({
        email: identifier.toLowerCase(),
        role: "customer",
      })
    : await User.findOne({
        mobile: normalizeMobile(identifier),
        role: "customer",
      });

  if (
    !user?.passwordHash ||
    !(await bcrypt.compare(password, user.passwordHash))
  ) {
    throw unauthorized("Invalid credentials");
  }

  if (user.status !== "active") {
    throw unauthorized("Account is not active");
  }

  await writeAudit(req, "auth.customer.login", "User", String(user._id));

  res.json({
    success: true,
    data: await authPayload(user),
  });
}
