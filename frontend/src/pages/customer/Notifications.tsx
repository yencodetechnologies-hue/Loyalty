
import { useCallback, useEffect, useState } from "react";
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
import { api } from "../../services/api";

type NotificationType = "reward" | "offer" | "expiry" | "activity";
type FilterType = "all" | "unread" | "read";

interface ApiNotification {
  _id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  shopId?: {
    name?: string;
  } | string;
  createdAt: string;
}

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  shop: string;
  time: string;
  read: boolean;
}

const getErrorMessage = (error: unknown): string => {
  const err = error as {
    response?: {
      data?: {
        error?: { message?: string };
        message?: string;
      };
    };
    message?: string;
  };

  return (
    err.response?.data?.error?.message ||
    err.response?.data?.message ||
    err.message ||
    "Something went wrong. Please try again."
  );
};

const getNotificationType = (type: string): NotificationType => {
  const normalizedType = type.toLowerCase();

  if (normalizedType === "reward") return "reward";
  if (normalizedType === "offer") return "offer";
  if (normalizedType === "expiry") return "expiry";

  return "activity";
};

const formatRelativeTime = (dateString: string): string => {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "Recently";

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days} day${days === 1 ? "" : "s"} ago`;
  }

  return date.toLocaleDateString();
};

const mapNotification = (item: ApiNotification): Notification => ({
  id: item._id,
  type: getNotificationType(item.type),
  title: item.title,
  message: item.body,
  shop:
    typeof item.shopId === "object" && item.shopId?.name
      ? item.shopId.name
      : "Loyalty Rewards",
  time: formatRelativeTime(item.createdAt),
  read: item.read,
});

const Notifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/customer/notifications", {
        params: {
          page: 1,
          limit: 100,
        },
      });

      const items = response.data?.data?.items;

      setNotifications(
        Array.isArray(items)
          ? items.map((item: ApiNotification) => mapNotification(item))
          : []
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  const readCount = notifications.filter(
    (notification) => notification.read
  ).length;

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === "unread") return !notification.read;
    if (filter === "read") return notification.read;
    return true;
  });

  const markAsRead = async (id: string) => {
    try {
      setActionLoading(id);
      setError("");

      await api.post(`/customer/notifications/${id}/read`);

      setNotifications((prev) =>
        prev.map((notification) =>
          notification.id === id
            ? { ...notification, read: true }
            : notification
        )
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(null);
    }
  };

  const markAllAsRead = async () => {
    try {
      setActionLoading("read-all");
      setError("");

      await api.post("/customer/notifications/read-all");

      setNotifications((prev) =>
        prev.map((notification) => ({
          ...notification,
          read: true,
        }))
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(null);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      setActionLoading(id);
      setError("");

      await api.delete(`/customer/notifications/${id}`);

      setNotifications((prev) =>
        prev.filter((notification) => notification.id !== id)
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(null);
    }
  };

  const getIcon = (type: NotificationType) => {
    switch (type) {
      case "reward":
        return <Gift className="w-5 h-5" />;
      case "offer":
        return <Sparkles className="w-5 h-5" />;
      case "expiry":
        return <Clock className="w-5 h-5" />;
      default:
        return <Bell className="w-5 h-5" />;
    }
  };

  const getIconStyle = (type: NotificationType) => {
    switch (type) {
      case "reward":
        return "bg-pink-100 text-pink-600";
      case "offer":
        return "bg-purple-100 text-purple-600";
      case "expiry":
        return "bg-orange-100 text-orange-600";
      default:
        return "bg-blue-100 text-blue-600";
    }
  };

  return (
    <CustomerLayout>
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50 p-4 md:p-8">
        <div className="max-w-5xl mx-auto">

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 text-white shadow-lg">
                  <Bell className="w-6 h-6" />
                </div>

                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
                    Notifications
                  </h1>
                  <p className="text-gray-500 text-sm mt-1">
                    Stay updated with your rewards and offers
                  </p>
                </div>
              </div>
            </div>

            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                disabled={actionLoading === "read-all"}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white border border-pink-200 text-pink-600 font-medium hover:bg-pink-50 transition disabled:opacity-50"
              >
                <CheckCheck className="w-4 h-4" />
                {actionLoading === "read-all"
                  ? "Updating..."
                  : "Mark all as read"}
              </button>
            )}
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-pink-100">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Total Notifications</p>
                <Bell className="w-5 h-5 text-purple-500" />
              </div>
              <p className="text-3xl font-bold text-gray-800 mt-2">
                {notifications.length}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-sm border border-pink-100">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Unread</p>
                <AlertCircle className="w-5 h-5 text-pink-500" />
              </div>
              <p className="text-3xl font-bold text-pink-600 mt-2">
                {unreadCount}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-sm border border-pink-100">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Read</p>
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              </div>
              <p className="text-3xl font-bold text-green-600 mt-2">
                {readCount}
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 mb-6">
            {(["all", "unread", "read"] as FilterType[]).map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`px-5 py-2.5 rounded-xl text-sm font-medium capitalize transition ${
                  filter === item
                    ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md"
                    : "bg-white text-gray-600 border border-gray-200 hover:border-pink-300"
                }`}
              >
                {item}
                {item === "unread" && unreadCount > 0 && (
                  <span className="ml-2 text-xs">
                    ({unreadCount})
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <span>{error}</span>
              <button
                onClick={fetchNotifications}
                className="font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Notifications List */}
          <div className="space-y-4">
            {loading ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-pink-100">
                <div className="w-9 h-9 mx-auto mb-4 rounded-full border-4 border-pink-200 border-t-pink-600 animate-spin" />
                <p className="text-gray-500">Loading notifications...</p>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-pink-100 shadow-sm">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-pink-50 flex items-center justify-center">
                  <Bell className="w-8 h-8 text-pink-400" />
                </div>

                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  {filter === "unread"
                    ? "No unread notifications"
                    : filter === "read"
                    ? "No read notifications"
                    : "You're all caught up!"}
                </h3>

                <p className="text-gray-500 text-sm">
                  {filter === "all"
                    ? "Your notifications will appear here when you receive updates."
                    : "There are no notifications in this category."}
                </p>
              </div>
            ) : (
              filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`bg-white rounded-2xl p-5 border shadow-sm transition hover:shadow-md ${
                    notification.read
                      ? "border-gray-100"
                      : "border-pink-200 bg-gradient-to-r from-white to-pink-50/40"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`p-3 rounded-xl shrink-0 ${getIconStyle(
                        notification.type
                      )}`}
                    >
                      {getIcon(notification.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-gray-800">
                              {notification.title}
                            </h3>

                            {!notification.read && (
                              <span className="w-2 h-2 rounded-full bg-pink-500" />
                            )}
                          </div>

                          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                            {notification.message}
                          </p>
                        </div>

                        <span className="text-xs text-gray-400 whitespace-nowrap">
                          {notification.time}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <Store className="w-4 h-4" />
                          {notification.shop}
                        </div>

                        <div className="flex items-center gap-3">
                          {!notification.read && (
                            <button
                              onClick={() => markAsRead(notification.id)}
                              disabled={actionLoading === notification.id}
                              className="text-xs font-semibold text-purple-600 hover:text-purple-800 disabled:opacity-50"
                            >
                              Mark as read
                            </button>
                          )}

                          <button
                            onClick={() =>
                              deleteNotification(notification.id)
                            }
                            disabled={actionLoading === notification.id}
                            className="text-gray-400 hover:text-red-500 transition disabled:opacity-50"
                            title="Delete notification"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>
      </div>
    </CustomerLayout>
  );
};

export default Notifications;
