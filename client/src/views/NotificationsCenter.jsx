import React, { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "@/lib/routing";
import { motion } from "framer-motion";
import {
  FiArrowRight,
  FiBell,
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiCreditCard,
  FiTrash2,
  FiInbox,
  FiMail,
  FiMessageSquare,
  FiPackage,
  FiRadio,
  FiRefreshCw,
  FiTruck,
} from "react-icons/fi";
import {
  clearAllNotifications,
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../store/notificationsSlice";
import {
  formatNotificationTime,
  getNotificationRoleCopy,
  getNotificationTarget,
  getNotificationTypeLabel,
} from "../utils/notificationHelpers";
import ConfirmModal from "../components/ConfirmModal";

const filterOptions = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];

const MotionButton = motion.button;

const getNotificationMeta = (notification) => {
  switch (String(notification?.type || "").trim()) {
    case "order_schedule_reminder":
      return {
        Icon: FiCalendar,
        badgeClass: "bg-indigo-100 text-indigo-700",
        iconClass: "bg-indigo-500/10 text-indigo-700",
      };
    case "admin_order_created":
    case "order_created":
      return {
        Icon: FiPackage,
        badgeClass: "bg-sky-100 text-sky-700",
        iconClass: "bg-sky-500/10 text-sky-700",
      };
    case "order_status_updated":
    case "order_cancelled":
    case "order_cancellation_requested":
    case "order_cancellation_updated":
      return {
        Icon: FiTruck,
        badgeClass: "bg-amber-100 text-amber-700",
        iconClass: "bg-amber-500/10 text-amber-700",
      };
    case "payment_status_updated":
      return {
        Icon: FiCreditCard,
        badgeClass: "bg-emerald-100 text-emerald-700",
        iconClass: "bg-emerald-500/10 text-emerald-700",
      };
    case "review_pending":
    case "review_status_updated":
      return {
        Icon: FiMessageSquare,
        badgeClass: "bg-violet-100 text-violet-700",
        iconClass: "bg-violet-500/10 text-violet-700",
      };
    case "contact_submission":
      return {
        Icon: FiMail,
        badgeClass: "bg-cyan-100 text-cyan-700",
        iconClass: "bg-cyan-500/10 text-cyan-700",
      };
    default:
      return {
        Icon: FiBell,
        badgeClass: "bg-slate-100 text-slate-700",
        iconClass: "bg-slate-500/10 text-slate-700",
      };
  }
};

const formatNotificationText = (text) =>
  String(text || "").replace(
    /\bORD-\d{6,}-(\d+)\b/gi,
    (_match, suffix) => `ORD-${suffix.slice(-4).padStart(4, "0")}`,
  );

const NotificationsCenter = ({ user, onNavigate }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    items: notifications = [],
    isLoading,
    streamConnected,
  } = useSelector((state) => state.notifications);
  const [filter, setFilter] = useState("all");
  const [openingId, setOpeningId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [clearingAll, setClearingAll] = useState(false);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);

  const copy = getNotificationRoleCopy(user);
  const unreadCount = notifications.filter((item) => !item.isRead).length;
  const summary = {
    total: notifications.length,
    unread: unreadCount,
    read: Math.max(0, notifications.length - unreadCount),
  };

  const filteredNotifications = useMemo(() => {
    if (filter === "unread") {
      return notifications.filter((item) => !item.isRead);
    }

    if (filter === "read") {
      return notifications.filter((item) => item.isRead);
    }

    return notifications;
  }, [filter, notifications]);

  const refreshNotifications = () => {
    dispatch(fetchNotifications());
  };

  const handleMarkAllRead = () => {
    dispatch(markAllNotificationsRead());
  };

  const handleDeleteNotification = async (event, notificationId) => {
    event.stopPropagation();
    if (!notificationId) return;

    try {
      setDeletingId(notificationId);
      await dispatch(deleteNotification(notificationId)).unwrap();
    } finally {
      setDeletingId("");
    }
  };

  const handleClearAllNotifications = async () => {
    if (!notifications.length) return;

    try {
      setClearingAll(true);
      await dispatch(clearAllNotifications()).unwrap();
      setShowClearAllConfirm(false);
    } finally {
      setClearingAll(false);
    }
  };

  const openNotification = async (notification) => {
    if (!notification) return;

    try {
      setOpeningId(notification._id || "");

      if (notification._id && !notification.isRead) {
        await dispatch(markNotificationRead(notification._id));
      }

      const target = getNotificationTarget(notification, user);
      const link = String(notification?.link || "").trim();

      if (target?.targetTab && onNavigate) {
        onNavigate(target.targetTab);
        return;
      }

      if (link && link !== "/dashboard") {
        navigate(link);
      }
    } finally {
      setOpeningId("");
    }
  };

  return (
    <div
      className="space-y-6"
      style={{ fontFamily: 'var(--brand-font-family, "Poppins", sans-serif)' }}
    >
      <div className="rounded-2xl border border-gray-200/90 bg-white p-5 sm:p-6 shadow-[0_1px_8px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-400">
              Live Alerts
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              {copy.title}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-gray-500">
              {copy.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-semibold text-gray-700">
              <FiRadio
                className={`h-3.5 w-3.5 ${
                  streamConnected ? "text-emerald-600" : "text-amber-500"
                }`}
              />
              <span>{streamConnected ? "Live connected" : "Reconnecting"}</span>
            </div>
            <button
              type="button"
              onClick={refreshNotifications}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
            >
              <FiRefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { label: "Total", value: summary.total, icon: FiInbox },
          { label: "Unread", value: summary.unread, icon: FiBell },
          { label: "Read", value: summary.read, icon: FiCheckCircle },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-[0_1px_8px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gray-400">
                  {item.label}
                </p>
                <p className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900 tabular-nums">
                  {item.value}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
                <item.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-[0_1px_8px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {filterOptions.map((option) => {
              const active = filter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFilter(option.value)}
                  className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    active
                      ? "bg-gray-900 text-white"
                      : "border border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={!unreadCount}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <FiCheck className="h-4 w-4" />
              Mark all as read
            </button>
            <button
              type="button"
              onClick={() => setShowClearAllConfirm(true)}
              disabled={!notifications.length || clearingAll}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs sm:text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <FiTrash2 className="h-4 w-4" />
              {clearingAll ? "Deleting..." : "Delete all"}
            </button>
          </div>
        </div>

        <div className="mt-4">
          {filteredNotifications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/70 px-6 py-10 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-gray-400 border border-gray-200/80">
                <FiInbox className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-gray-900">
                Nothing to review here
              </h3>
              <p className="mt-1 text-xs text-gray-500">{copy.empty}</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-200/90 bg-white divide-y divide-gray-100 overflow-hidden">
              {filteredNotifications.map((notification) => {
                const { Icon, badgeClass, iconClass } =
                  getNotificationMeta(notification);
                const typeLabel = getNotificationTypeLabel(notification);
                const opening = openingId === notification._id;
                const deleting = deletingId === notification._id;

                return (
                  <div
                    key={notification._id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openNotification(notification)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openNotification(notification);
                      }
                    }}
                    className={`group flex items-center justify-between gap-3 px-4 py-3 text-left transition cursor-pointer ${
                      notification.isRead
                        ? "bg-white hover:bg-gray-50/80"
                        : "bg-slate-50/80 border-l-3 border-l-slate-900 hover:bg-slate-100/70"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <span
                        className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconClass}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-gray-900 truncate">
                            {formatNotificationText(
                              notification.title || "Notification",
                            )}
                          </h3>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${badgeClass}`}
                          >
                            {typeLabel}
                          </span>
                          {!notification.isRead && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gray-900 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                              New
                            </span>
                          )}
                          <span className="text-[11px] text-gray-400">
                            {formatNotificationTime(notification.createdAt)}
                          </span>
                        </div>

                        {notification.message ? (
                          <p className="mt-0.5 text-xs text-gray-600 line-clamp-1">
                            {formatNotificationText(notification.message)}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(event) =>
                          handleDeleteNotification(event, notification._id)
                        }
                        disabled={deleting}
                        title="Delete notification"
                        aria-label="Delete notification"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      >
                        <FiTrash2 className="h-3.5 w-3.5" />
                      </button>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 group-hover:text-gray-900 transition-colors">
                        <span>{opening ? "Opening..." : "Open"}</span>
                        <FiArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={showClearAllConfirm}
        title="Delete all notifications?"
        message="This will permanently remove every notification from your account. This action cannot be undone."
        confirmLabel="Delete all"
        cancelLabel="Cancel"
        isDanger
        isLoading={clearingAll}
        onCancel={() => {
          if (!clearingAll) {
            setShowClearAllConfirm(false);
          }
        }}
        onConfirm={handleClearAllNotifications}
      />
    </div>
  );
};

export default NotificationsCenter;
