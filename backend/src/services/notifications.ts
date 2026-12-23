
import { Notification } from "../models/Notification";
import { User } from "../models/User";
import { Shop } from "../models/Shop";
import { env } from "../config/env";

type NotifyInput = {
  userId: string;
  shopId?: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  preference?: "offers" | "stamps" | "rewards" | "expiry";
};

type ShopNotificationPreference =
  | "newCustomer"
  | "rewardRedeemed"
  | "offerExpiry"
  | "dailySummary";

type ShopOwnerNotifyInput = {
  shopId: string;
  preference: ShopNotificationPreference;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  dedupeKey?: string;
};

let messaging: { send: (message: never) => Promise<unknown> } | null = null;
let firebaseTried = false;

async function getMessaging() {
  if (firebaseTried) return messaging;

  firebaseTried = true;

  if (
    !env.firebaseProjectId ||
    !env.firebaseClientEmail ||
    !env.firebasePrivateKey
  ) {
    return null;
  }

  try {
    const { getApps, initializeApp, cert } =
      await import("firebase-admin/app");

    const { getMessaging } =
      await import("firebase-admin/messaging");

    if (!getApps().length) {
      initializeApp({
        credential: cert({
          projectId: env.firebaseProjectId,
          clientEmail: env.firebaseClientEmail,
          privateKey: env.firebasePrivateKey,
        }),
      });
    }

    messaging = getMessaging() as unknown as {
      send: (message: never) => Promise<unknown>;
    };

    return messaging;
  } catch (error) {
    console.warn("FCM is not available", error);
    return null;
  }
}

export async function notifyUser(input: NotifyInput) {
  const user = await User.findById(input.userId);

  if (!user) return null;

  if (
    input.preference &&
    user.notificationSettings &&
    user.notificationSettings[input.preference] === false
  ) {
    return null;
  }

  const notification = await Notification.create({
    userId: input.userId,
    shopId: input.shopId,
    type: input.type,
    title: input.title,
    body: input.body,
    data: input.data,
  });

  const client = await getMessaging();

  if (client && user.fcmTokens?.length) {
    await Promise.all(
      user.fcmTokens.map(async (token) => {
        try {
          await client.send({
            token,
            notification: {
              title: input.title,
              body: input.body,
            },
            data: Object.fromEntries(
              Object.entries(input.data ?? {}).map(([key, value]) => [
                key,
                String(value),
              ])
            ),
          } as never);
        } catch (error) {
          console.warn("FCM send failed", error);
        }
      })
    );
  } else if (!env.isTest) {
    console.log(
      `[notify] ${input.type} -> ${input.userId}: ${input.title}`
    );
  }

  return notification;
}

/**
 * Sends a notification to the shop owner only when the
 * corresponding shop notification setting is enabled.
 *
 * dedupeKey prevents the same event from creating duplicate
 * database notifications.
 */
export async function notifyShopOwner(
  input: ShopOwnerNotifyInput
) {
  const shop = await Shop.findById(input.shopId);

  if (!shop || !shop.ownerId) return null;

  const enabled = shop.settings?.notifications?.[input.preference];

  if (enabled === false) return null;

  const data = {
    ...(input.data ?? {}),
    ...(input.dedupeKey
      ? { dedupeKey: input.dedupeKey }
      : {}),
  };

  if (input.dedupeKey) {
    const existing = await Notification.findOne({
      userId: shop.ownerId,
      shopId: shop._id,
      type: input.type,
      "data.dedupeKey": input.dedupeKey,
    });

    if (existing) return existing;
  }

  return notifyUser({
    userId: String(shop.ownerId),
    shopId: String(shop._id),
    type: input.type,
    title: input.title,
    body: input.body,
    data,
  });
}

type Emitter = (
  room: string,
  event: string,
  payload: unknown
) => void;

let emitFn: Emitter | null = null;

export function setRealtimeEmitter(fn: Emitter) {
  emitFn = fn;
}

export function emitRealtime(
  room: string,
  event: string,
  payload: unknown
) {
  emitFn?.(room, event, payload);
}
