"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useNotificationStore } from "@/store/notification";
import { useAuthStore } from "@/store/auth";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  MessageSquare,
  Award,
  Ticket,
  Info,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";

function getRelativeTime(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "الآن";
  if (diffInSeconds < 3600) return `منذ ${Math.floor(diffInSeconds / 60)} دقيقة`;
  if (diffInSeconds < 86400) return `منذ ${Math.floor(diffInSeconds / 3600)} ساعة`;
  if (diffInSeconds < 604800) return `منذ ${Math.floor(diffInSeconds / 86400)} يوم`;
  return date.toLocaleDateString("ar-TN");
}

export function NotificationBell({ align = "start" }: { align?: "start" | "end" } = {}) {
  // "end" anchors the dropdown to the bell's right edge so it opens toward the page center.
  const popoverAlign = align === "end" ? "sm:right-0 sm:left-auto" : "sm:left-0 sm:right-auto";
  const router = useRouter();
  const { user, token } = useAuthStore();
  const userId = user?.id || (user as any)?._id;
  const {
    getUserNotifications,
    getUnreadCount,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
  } = useNotificationStore();

  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync notifications from server on mount and every 45s
  useEffect(() => {
    if (token) {
      fetchNotifications(token);
      const interval = setInterval(() => {
        fetchNotifications(token);
      }, 45000);
      return () => clearInterval(interval);
    }
  }, [token, fetchNotifications]);

  const notifications = getUserNotifications(userId);
  const unreadCount = getUnreadCount(userId);

  const filteredNotifications = notifications.filter((n) => {
    if (filter === "unread") return !n.isRead;
    return true;
  });

  // Close dropdown on click/tap outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "private_consultation":
        return <Lock className="w-4 h-4 text-amber-500" />;
      case "chat_message":
        return <MessageSquare className="w-4 h-4 text-brand-primary" />;
      case "qa_reply":
        return <MessageSquare className="w-4 h-4 text-blue-500" />;
      case "certificate":
        return <Award className="w-4 h-4 text-[#F95353]" />;
      case "course_activation":
        return <Ticket className="w-4 h-4 text-emerald-500" />;
      default:
        return <Info className="w-4 h-4 text-amber-500" />;
    }
  };

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (token && !isOpen) {
            fetchNotifications(token);
          }
        }}
        className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-surface hover:bg-surface/80 border border-border/40 text-text-primary transition-all duration-300 shadow-xs hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
        aria-label="الإشعارات"
      >
        <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-text-secondary" />

        {/* Unread Badge Counter */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] sm:min-w-[20px] sm:h-[20px] px-1 bg-[#F95353] text-white text-[9px] sm:text-[10px] font-black rounded-full flex items-center justify-center border-2 border-background shadow-sm animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dropdown Popover */}
      {isOpen && (
        <div
          className={`fixed left-3 right-3 top-[4.25rem] w-auto sm:absolute sm:top-full sm:mt-3 sm:w-[380px] ${popoverAlign} bg-surface border border-border/40 rounded-3xl shadow-2xl overflow-hidden z-[100] animate-in fade-in zoom-in-95 duration-200 text-right`}
          dir="rtl"
        >
          {/* Top Header */}
          <div className="p-4 px-5 border-b border-border/40 bg-surface/50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="font-black text-base text-text-primary whitespace-nowrap">الإشعارات</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 bg-[#F95353]/15 text-[#F95353] text-[11px] font-extrabold rounded-full whitespace-nowrap">
                  {unreadCount} جديد
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllAsRead(token)}
                  className="text-[11px] font-bold text-text-secondary hover:text-brand-primary flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>قراءة الكل</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={() => clearAll(token)}
                  className="text-[11px] font-bold text-text-secondary hover:text-red-500 flex items-center gap-1 transition-colors cursor-pointer"
                  title="مسح كافة الإشعارات"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>مسح</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex border-b border-border/30 px-3 pt-2 bg-surface/30">
            <button
              onClick={() => setFilter("all")}
              className={cn(
                "pb-2.5 px-4 text-xs font-extrabold transition-all border-b-2 cursor-pointer",
                filter === "all"
                  ? "border-[#F95353] text-[#F95353]"
                  : "border-transparent text-text-secondary hover:text-text-primary"
              )}
            >
              الكل ({notifications.length})
            </button>
            <button
              onClick={() => setFilter("unread")}
              className={cn(
                "pb-2.5 px-4 text-xs font-extrabold transition-all border-b-2 cursor-pointer",
                filter === "unread"
                  ? "border-[#F95353] text-[#F95353]"
                  : "border-transparent text-text-secondary hover:text-text-primary"
              )}
            >
              غير مقروء ({unreadCount})
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-[60vh] sm:max-h-[360px] overflow-y-auto divide-y divide-border/20">
            {filteredNotifications.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Bell className="w-10 h-10 text-text-secondary/30 mx-auto" />
                <p className="text-xs font-bold text-text-secondary">لا توجد إشعارات حالياً</p>
              </div>
            ) : (
              filteredNotifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => {
                    markAsRead(notif.id, token);
                    if (notif.link) {
                      router.push(notif.link);
                      setIsOpen(false);
                    }
                  }}
                  className={cn(
                    "p-4 flex items-start gap-3 transition-all duration-200 cursor-pointer group hover:bg-surface/80",
                    !notif.isRead && "bg-[#F95353]/5"
                  )}
                >
                  {/* Category Icon Container */}
                  <div className="w-9 h-9 rounded-xl bg-surface border border-border/40 flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                    {getNotificationIcon(notif.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="text-xs font-black text-text-primary truncate">
                        {notif.title}
                      </h4>
                      <span className="text-[10px] text-text-secondary/70 font-semibold shrink-0">
                        {getRelativeTime(notif.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-text-secondary line-clamp-2 leading-relaxed">
                      {notif.message}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    {!notif.isRead && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(notif.id, token);
                        }}
                        className="p-1.5 text-text-secondary hover:text-emerald-500 rounded-md"
                        title="تعليم كمقروء"
                        aria-label="تعليم كمقروء"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotification(notif.id, token);
                      }}
                      className="p-1.5 text-text-secondary hover:text-red-500 rounded-md"
                      title="حذف"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}