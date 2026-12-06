"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { resolveSlugForFandomName, type NotificationDto } from "@/lib/api";
import { BellIcon, CloseIcon, VerifiedBadgeIcon } from "./icons";
import { useWeverseApp } from "./WeverseAppProvider";

export function resolveNotificationHref(item: NotificationDto): string {
  const fandomSlug = item.fandomName
    ? resolveSlugForFandomName(item.fandomName)
    : null;
  const t = (item.type || "").toUpperCase();
  const targetType = (item.targetType || "").toUpperCase();

  if (t === "ARTIST_LIVE" || targetType === "LIVESTREAM") {
    return fandomSlug ? `/${fandomSlug}?tab=LIVE` : "/";
  }
  if (t === "FAN_LETTER" || targetType === "FAN_LETTER") {
    return fandomSlug ? `/${fandomSlug}?tab=${encodeURIComponent("Fan Letter")}` : "/profile";
  }
  if (t === "ARTIST_POST") {
    return fandomSlug ? `/${fandomSlug}?tab=Artist` : "/";
  }
  if (
    t === "POST_REACTION" ||
    t === "POST_COMMENT" ||
    t === "COMMENT_REACTION" ||
    t === "COMMENT_REPLY"
  ) {
    return fandomSlug ? `/${fandomSlug}?tab=Fan` : "/";
  }
  if (t === "EVENT_STATUS" || targetType === "EVENT") {
    return item.targetId ? `/notice/${item.targetId}` : "/profile";
  }
  if (t === "NEW_FOLLOWER" || targetType === "USER") {
    return item.targetId ? `/users/${item.targetId}` : "/profile";
  }
  if (t === "DM_MESSAGE" || t === "DM_LIKED" || targetType === "DM_ROOM") {
    return "/";
  }
  if (t === "SYSTEM") {
    return "/notifications";
  }
  return "/notifications";
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return "Just now";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

interface NotificationBellButtonProps {
  variant?: "light" | "dark";
}

export function NotificationBellButton({
  variant = "light",
}: NotificationBellButtonProps) {
  const {
    user,
    notifications,
    unreadNotificationCount,
    notificationsLoading,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotificationItem,
    openLoginModal,
    openDmRoom,
    openDmHome,
  } = useWeverseApp();

  const [open, setOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<"all" | "unread">("all");
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleToggle = () => {
    if (!user) {
      openLoginModal();
      return;
    }
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      void refreshNotifications();
    }
  };

  const visibleItems =
    filterMode === "unread"
      ? notifications.filter((item) => !(item.read ?? item.isRead))
      : notifications;

  const badgeLabel =
    unreadNotificationCount > 99 ? "99+" : String(unreadNotificationCount);

  return (
    <div ref={containerRef} className="relative flex items-center">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        aria-expanded={open}
        className={`relative flex items-center justify-center transition-colors ${
          variant === "dark"
            ? "h-[36px] w-[36px] rounded-full text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] hover:bg-white/15"
            : "h-[40px] w-[40px] rounded-[8px] bg-transparent text-black hover:bg-black/[0.04]"
        }`}
      >
        <BellIcon
          className={variant === "dark" ? "h-[22px] w-[22px]" : "h-[24px] w-[24px]"}
        />
        {user && unreadNotificationCount > 0 && (
          <span className="absolute right-[3px] top-[3px] flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#e53955] px-[4px] text-[10px] font-extrabold leading-none text-white ring-2 ring-white">
            {badgeLabel}
          </span>
        )}
      </button>

      {open && user && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 top-[calc(100%+8px)] z-[140] w-[380px] max-w-[calc(100vw-24px)] overflow-hidden rounded-[16px] border border-black/[0.08] bg-white text-black shadow-[0_18px_48px_rgba(0,0,0,0.18)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-black/[0.06] px-[16px] py-[12px]">
            <div className="flex items-center gap-[8px]">
              <strong className="text-[15px] font-extrabold text-black">
                Notifications
              </strong>
              {unreadNotificationCount > 0 && (
                <span className="rounded-full bg-[#e53955]/10 px-[8px] py-[2px] text-[11px] font-extrabold text-[#e53955]">
                  {unreadNotificationCount} unread
                </span>
              )}
            </div>
            <div className="flex items-center gap-[6px]">
              {unreadNotificationCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllNotificationsRead()}
                  className="rounded-full bg-[#dffafb] px-[10px] py-[4px] text-[11px] font-bold text-[#008b94] hover:bg-[#c8f5f7]"
                >
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="flex h-[28px] w-[28px] items-center justify-center rounded-full text-[#777777] hover:bg-black/[0.05]"
              >
                <CloseIcon className="h-[16px] w-[16px]" />
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-[6px] border-b border-black/[0.05] bg-[#f9fafc] px-[14px] py-[8px]">
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              className={`rounded-full px-[12px] py-[4px] text-[12px] font-bold transition-colors ${
                filterMode === "all"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#666666] hover:bg-black/[0.05]"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("unread")}
              className={`rounded-full px-[12px] py-[4px] text-[12px] font-bold transition-colors ${
                filterMode === "unread"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#666666] hover:bg-black/[0.05]"
              }`}
            >
              Unread ({unreadNotificationCount})
            </button>
          </div>

          {/* List */}
          <div className="max-h-[400px] overflow-y-auto divide-y divide-black/[0.05]">
            {notificationsLoading && visibleItems.length === 0 ? (
              <div className="px-[16px] py-[36px] text-center text-[13px] text-[#888888]">
                Loading notifications...
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="px-[16px] py-[40px] text-center">
                <p className="m-0 text-[14px] font-bold text-[#333333]">
                  {filterMode === "unread"
                    ? "You're all caught up!"
                    : "No notifications yet"}
                </p>
                <p className="mb-0 mt-[4px] text-[12px] text-[#888888]">
                  Artist updates, comments, reactions, and event tickets will appear here.
                </p>
              </div>
            ) : (
              visibleItems.slice(0, 15).map((item) => {
                const isRead = Boolean(item.read ?? item.isRead);
                const isArtistActor =
                  item.actorRole?.toUpperCase() === "ARTIST" ||
                  item.actorVerified;
                const href = resolveNotificationHref(item);
                const initial = (item.actorName || "W").charAt(0).toUpperCase();

                return (
                  <div
                    key={item.id}
                    className={`group relative flex items-start gap-[10px] px-[14px] py-[11px] transition-colors ${
                      !isRead
                        ? isArtistActor
                          ? "bg-[#eefcfd] hover:bg-[#e1f9fb]"
                          : "bg-[#f5fbfd] hover:bg-[#ebf7fb]"
                        : "bg-white hover:bg-[#f7f8fa]"
                    }`}
                  >
                    <Link
                      href={href}
                      onClick={(e) => {
                        const upperType = (item.type || "").toUpperCase();
                        if (
                          upperType === "DM_MESSAGE" ||
                          upperType === "DM_LIKED"
                        ) {
                          e.preventDefault();
                          if (item.targetId) {
                            openDmRoom(item.targetId);
                          } else {
                            openDmHome();
                          }
                        }
                        if (!isRead) {
                          void markNotificationRead(item.id);
                        }
                        setOpen(false);
                      }}
                      className="flex min-w-0 flex-1 items-start gap-[10px] text-inherit no-underline"
                    >
                      {item.actorAvatar ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.actorAvatar}
                          alt={item.actorName}
                          className="h-[36px] w-[36px] shrink-0 rounded-full object-cover ring-1 ring-black/10"
                        />
                      ) : (
                        <span
                          className={`flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold text-white ${
                            isArtistActor ? "bg-[#00b8c1]" : "bg-[#1d2b44]"
                          }`}
                        >
                          {initial}
                        </span>
                      )}

                      <div className="min-w-0 flex-1 pr-[18px]">
                        <div className="flex flex-wrap items-center gap-[5px]">
                          <span className="truncate text-[13px] font-bold text-black">
                            {item.title || item.actorName}
                          </span>
                          {isArtistActor && (
                            <VerifiedBadgeIcon className="h-[13px] w-[13px] shrink-0" />
                          )}
                          {!isRead && (
                            <span
                              aria-label="Unread"
                              className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#00cbd5]"
                            />
                          )}
                        </div>
                        <p className="mb-0 mt-[2px] line-clamp-2 text-[12px] leading-[17px] text-[#4c4c4c]">
                          {item.message}
                        </p>
                        <div className="mt-[4px] flex items-center gap-[6px] text-[11px] text-[#8b8b8b]">
                          <span>{formatRelativeTime(item.createdAt)}</span>
                          {item.fandomName && (
                            <>
                              <span>·</span>
                              <span className="font-semibold text-[#008b94]">
                                {item.fandomName}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void deleteNotificationItem(item.id);
                      }}
                      aria-label="Delete notification"
                      className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full text-[#999999] opacity-0 transition-opacity hover:bg-black/[0.06] hover:text-[#222222] group-hover:opacity-100 max-[673px]:opacity-100"
                    >
                      <CloseIcon className="h-[13px] w-[13px]" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-black/[0.06] bg-[#f9fafc] px-[16px] py-[10px] text-center">
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="text-[12px] font-extrabold text-[#008b94] no-underline hover:underline"
            >
              View all notifications →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
