
import { useState } from "react";
import {
  Bell,
  Gift,
  Clock,
  CheckCircle2,
  AlertCircle,
  Store,
  Trash2,
  CheckCheck,
  Sparkles,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";

type NotificationType = "reward" | "offer" | "expiry" | "activity";

interface Notification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  shop: string;
  time: string;
  read: boolean;
}

const initialNotifications: Notification[] = [
  {
    id: 1,
    type: "reward",
    title: "Your free juice is ready! 🎉",
    message:
      "Congratulations! You completed all 5 stamps at Fresh Juice Corner. Redeem your free juice now.",
    shop: "Fresh Juice Corner",
    time: "10 minutes ago",
    read: false,
  },
  {
    id: 2,
    type: "offer",
    title: "A new offer is waiting for you",
    message:
      "Get 20% off on your next purchase. Explore the latest offer from the shop.",
    shop: "The Coffee House",
    time: "2 hours ago",
    read: false,
  },
  {
    id: 3,
    type: "expiry",
    title: "Your offer is expiring soon",
    message:
      "Your active loyalty offer is about to expire. Complete your remaining purchases before the deadline.",
    shop: "Sweet Treats Bakery",
    time: "Yesterday",
    read: false,
  },
  {
    id: 4,
    type: "activity",
    title: "Purchase verified successfully",
    message:
      "Your purchase has been verified and a new stamp has been added to your loyalty card.",
    shop: "Fresh Juice Corner",
    time: "Yesterday",
    read: true,
  },
  {
    id: 5,
    type: "reward",
    title: "Reward redeemed successfully",
    message:
      "Your reward has been redeemed. Thank you for shopping with us!",
    shop: "The Coffee House",
    time: "2 days ago",
    read: true,
  },
];

const notificationStyles: Record<
  NotificationType,
  { icon: typeof Gift; background: string; color: string }
> = {
  reward: {
    icon: Gift,
    background: "bg-purple-100",
    color: "text-purple-600",
  },
  offer: {
    icon: Sparkles,
    background: "bg-pink-100",
    color: "text-pink-600",
  },
  expiry: {
    icon: Clock,
    background: "bg-orange-100",
    color: "text-orange-600",
  },
  activity: {
    icon: CheckCircle2,
    background: "bg-green-100",
    color: "text-green-600",
  },
};

export function Notifications() {
  const [notifications, setNotifications] =
    useState<Notification[]>(initialNotifications);

  const [filter, setFilter] = useState("All");

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === "Unread") return !notification.read;
    if (filter === "Read") return notification.read;
    return true;
  });

  const markAsRead = (id: number) => {
    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        read: true,
      }))
    );
  };

  const deleteNotification = (id: number) => {
    setNotifications((previous) =>
      previous.filter((notification) => notification.id !== id)
    );
  };

  return (
    <CustomerLayout>
      <div className="min-h-screen text-[#392044]">
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#a34bb5]">
              <Bell size={17} />
              CUSTOMER ACCOUNT
            </div>

            <h2 className="text-3xl font-bold">Notifications</h2>

            <p className="mt-2 text-sm text-[#887b91]">
              Stay updated on your offers, purchases and rewards.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-[#f0e2f5] bg-white px-4 py-3">
              <p className="text-xs text-[#887b91]">Unread messages</p>
              <p className="text-xl font-bold text-[#963eaa]">
                {unreadCount}
              </p>
            </div>

            <button
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#c34bb2] to-[#913bb1] px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCheck size={17} />
              <span className="hidden sm:inline">Mark all read</span>
            </button>
          </div>
        </div>

        {/* Summary */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#f0e2f5] bg-white p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
              <Bell size={20} />
            </div>
            <p className="text-sm text-[#887b91]">Total notifications</p>
            <h3 className="mt-1 text-2xl font-bold">
              {notifications.length}
            </h3>
          </div>

          <div className="rounded-2xl border border-[#f0e2f5] bg-white p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-pink-100 text-pink-600">
              <AlertCircle size={20} />
            </div>
            <p className="text-sm text-[#887b91]">Unread</p>
            <h3 className="mt-1 text-2xl font-bold">{unreadCount}</h3>
          </div>

          <div className="rounded-2xl border border-[#f0e2f5] bg-white p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-green-600">
              <CheckCircle2 size={20} />
            </div>
            <p className="text-sm text-[#887b91]">Read</p>
            <h3 className="mt-1 text-2xl font-bold">
              {notifications.length - unreadCount}
            </h3>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {["All", "Unread", "Read"].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                  filter === item
                    ? "bg-[#963eaa] text-white shadow-md"
                    : "border border-[#eddef2] bg-white text-[#796b82] hover:bg-[#f8effb]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <span className="text-sm text-[#887b91]">
            {filteredNotifications.length} notifications
          </span>
        </div>

        {/* Notification List */}
        <div className="space-y-3">
          {filteredNotifications.length > 0 ? (
            filteredNotifications.map((notification) => {
              const style = notificationStyles[notification.type];
              const Icon = style.icon;

              return (
                <div
                  key={notification.id}
                  className={`group relative rounded-2xl border p-5 transition hover:shadow-md ${
                    notification.read
                      ? "border-[#f0e2f5] bg-white"
                      : "border-[#e7c8f0] bg-[#fffaff]"
                  }`}
                >
                  {!notification.read && (
                    <span className="absolute right-5 top-5 h-2.5 w-2.5 rounded-full bg-[#bd48b1]" />
                  )}

                  <div className="flex gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${style.background} ${style.color}`}
                    >
                      <Icon size={22} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row">
                        <h3 className="pr-5 font-bold text-[#392044]">
                          {notification.title}
                        </h3>

                        <span className="shrink-0 text-xs text-[#a196aa]">
                          {notification.time}
                        </span>
                      </div>

                      <p className="mt-2 text-sm leading-6 text-[#796b82]">
                        {notification.message}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-xs font-medium text-[#a34bb5]">
                          <Store size={14} />
                          {notification.shop}
                        </span>

                        <div className="flex items-center gap-3">
                          {!notification.read && (
                            <button
                              onClick={() => markAsRead(notification.id)}
                              className="text-xs font-semibold text-[#963eaa] hover:underline"
                            >
                              Mark as read
                            </button>
                          )}

                          <button
                            onClick={() =>
                              deleteNotification(notification.id)
                            }
                            aria-label="Delete notification"
                            className="rounded-lg p-2 text-[#a196aa] transition hover:bg-red-50 hover:text-red-500"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-[#e7d5ee] bg-white px-5 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#f8edfb] text-[#a34bb5]">
                <Bell size={25} />
              </div>

              <h3 className="font-bold text-[#392044]">
                No notifications found
              </h3>

              <p className="mt-2 text-sm text-[#887b91]">
                You're all caught up. Check back later for updates.
              </p>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-[#a196aa]">
          This is sample notification data for the frontend preview.
        </p>
      </div>
    </CustomerLayout>
  );
}

export default Notifications;
