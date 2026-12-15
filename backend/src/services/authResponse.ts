import { HydratedDocument } from "mongoose";
import { IUser } from "../models/User";
import { issueRefreshToken, signAccessToken } from "./tokens";

export async function authPayload(user: HydratedDocument<IUser>) {
  const accessToken = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user);
  return {
    accessToken,
    refreshToken,
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      shopId: user.shopId ? String(user.shopId) : undefined,
      status: user.status,
      profileImage: user.profileImage,
    },
  };
}
