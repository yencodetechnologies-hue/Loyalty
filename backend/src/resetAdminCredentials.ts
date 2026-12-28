import bcrypt from "bcryptjs";
import { connectDb, disconnectDb } from "./config/db";
import { env } from "./config/env";
import { User } from "./models/User";

async function resetAdminCredentials() {
  if (env.nodeEnv !== "production") {
    throw new Error("Admin credential reset requires NODE_ENV=production.");
  }
  if (!process.argv.includes("--confirm-production-reset")) {
    throw new Error("Pass --confirm-production-reset to confirm the production account reset.");
  }
  if (!process.env.ADMIN_EMAIL?.trim() || !process.env.ADMIN_PASSWORD) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD explicitly in the production environment.");
  }

  const email = env.adminEmail.trim().toLowerCase();
  await connectDb();
  try {
    const byEmail = await User.findOne({ role: "super_admin", email });
    const byMobile = env.adminMobile
      ? await User.findOne({ role: "super_admin", mobile: env.adminMobile })
      : null;

    if (byEmail && byMobile && !byEmail._id.equals(byMobile._id)) {
      throw new Error("Email and mobile identify different Super Admin records. No account was changed.");
    }

    const admin = byEmail ?? byMobile;
    if (!admin) {
      throw new Error("No existing Super Admin matched the configured email or mobile. No account was created.");
    }

    const emailInUse = await User.findOne({ email, _id: { $ne: admin._id } });
    if (emailInUse) {
      throw new Error("The configured admin email belongs to another account. No account was changed.");
    }

    const emailMatchedBeforeReset = admin.email?.trim().toLowerCase() === email;
    admin.email = email;
    admin.passwordHash = await bcrypt.hash(env.adminPassword, 10);
    admin.refreshTokenHashes = [];
    await admin.save();

    const passwordVerified = await bcrypt.compare(env.adminPassword, admin.passwordHash);
    if (!passwordVerified) throw new Error("Password hash verification failed after saving.");

    console.log(`Updated existing Super Admin account. Email matched before reset: ${emailMatchedBeforeReset}.`);
  } finally {
    await disconnectDb();
  }
}

void resetAdminCredentials().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Admin credential reset failed.");
  process.exitCode = 1;
});
