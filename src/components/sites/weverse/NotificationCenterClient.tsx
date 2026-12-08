"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { notificationApi, type NotificationDto } from "@/lib/api";
import {
  formatRelativeTime,
  NotificationBellButton,
  resolveNotificationHref,
} from "./NotificationBellButton";
import {
  CloseIcon,
  DmMessageIcon,
  MenuIcon,
  VerifiedBadgeIcon,
  WeverseWordmarkIcon,
} from "./icons";
import { SearchCommunitiesDrawer } from "./SearchCommunitiesDrawer";
import { useWeverseApp } from "./WeverseAppProvider";
import { WeverseFooter } from "./WeverseFooter";
import { WeverseGlobalMenuDrawer } from "./WeverseGlobalMenuDrawer";

type CategoryTab = "all" | "unread" | "interactions" | "artist" | "events";

const CATEGORY_TABS: Array<{
  id: CategoryTab;
  label: string;
  types?: string;
  unreadOnly?: boolean;
}> = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread", unreadOnly: true },
  {
    id: "interactions",
    label: "Interactions",
    types: "POST_REACTION,COMMENT_REACTION,POST_COMMENT,COMMENT_REPLY,NEW_FOLLOWER",
  },
  {
    id: "artist",
    label: "Artist & LIVE",
    types: "ARTIST_POST,ARTIST_LIVE,FAN_LETTER",
  },
  {
    id: "events",
    label: "Events & System",
    types: "EVENT_STATUS,SYSTEM",
  },
];

export function NotificationCenterClient() {
  const {
    user,
    authHydrated,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotificationItem,
    clearReadNotifications,
    openLoginModal,
    openCookieModal,
    dmMode,
    setDmMode,
  } = useWeverseApp();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<CategoryTab>("all");
  const [items, setItems] = useState<NotificationDto[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadPage = useCallback(
    async (tab: CategoryTab, targetPage: number, append: boolean) => {
      if (!user) return;
      const spec = CATEGORY_TABS.find((t) => t.id === tab);
      setLoading(true);
      try {
        const res = await notificationApi.list({
          unreadOnly: spec?.unreadOnly,
          types: spec?.types,
          page: targetPage,
          size: 20,
        });
        const nextItems = res.content ?? [];
        setItems((prev) => (append ? [...prev, ...nextItems] : nextItems));
        setPage(targetPage);
        setHasMore(!res.last);
      } catch {
        if (!append) setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    if (!authHydrated || !user) return;
    void loadPage(activeTab, 0, false);
  }, [authHydrated, user, activeTab, loadPage]);

  const handleMarkOneRead = async (id: number) => {
    setItems((prev) =>
      prev.map((x) =>
        x.id === id
          ? { ...x, read: true, isRead: true, readAt: new Date().toISOString() }
          : x
      )
    );
    await markNotificationRead(id);
  };

  const handleMarkAllRead = async () => {
    setItems((prev) =>
      prev.map((x) => ({
        ...x,
        read: true,
        isRead: true,
        readAt: x.readAt ?? new Date().toISOString(),
      }))
    );
    await markAllNotificationsRead();
  };

  const handleDeleteOne = async (id: number) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
    await deleteNotificationItem(id);
  };

  const handleClearRead = async () => {
    setItems((prev) => prev.filter((x) => !(x.read ?? x.isRead)));
    await clearReadNotifications();
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-black">
      <header className="wev-header border-b border-black/[0.06] bg-white">
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Menu"
            className="flex h-[40px] w-[40px] items-center justify-center rounded-[8px] bg-transparent text-black hover:bg-black/[0.04]"
          >
            <MenuIcon className="h-[24px] w-[24px]" />
          </button>
          <Link
            href="/"
            aria-label="IllitOne Home"
            className="flex items-center text-black no-underline"
          >
            <WeverseWordmarkIcon className="h-[20px] w-[95px]" />
          </Link>
        </div>

        <div className="flex items-center gap-[4px]">
          <NotificationBellButton variant="light" />
          <button
            type="button"
            onClick={() =>
              setDmMode(dmMode === "closed" ? "home" : "minimized")
            }
            aria-label="IllitOne DM"
            className="flex h-[40px] w-[40px] items-center justify-center rounded-[8px] bg-transparent text-black hover:bg-black/[0.04]"
          >
            <DmMessageIcon className="h-[24px] w-[24px]" />
          </button>
        </div>
      </header>

      <WeverseGlobalMenuDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpenSearch={() => setSearchOpen(true)}
      />
      <SearchCommunitiesDrawer
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />

      <main className="mx-auto max-w-[820px] px-[20px] pb-[72px] pt-[84px]">
        {!authHydrated ? (
          <div className="rounded-[18px] bg-white p-[40px] text-center text-[14px] text-[#777777] shadow-sm">
            Loading notifications...
          </div>
        ) : !user ? (
          <div className="rounded-[18px] border border-black/[0.06] bg-white p-[42px] text-center shadow-sm">
            <h1 className="m-0 text-[22px] font-extrabold text-black">
              Notification Center
            </h1>
            <p className="mx-auto mb-0 mt-[10px] max-w-[400px] text-[14px] text-[#666666]">
              Sign in to view real-time artist updates, post interactions, fan letter alerts, and event ticket approvals.
            </p>
            <button
              type="button"
              onClick={() => openLoginModal()}
              className="mt-[20px] rounded-full bg-[#00cbd5] px-[24px] py-[10px] text-[14px] font-extrabold text-white hover:bg-[#00b8c1]"
            >
              Sign in to IllitOne
            </button>
          </div>
        ) : (
          <div className="space-y-[18px]">
            {/* Banner Header */}
            <section className="flex flex-wrap items-center justify-between gap-[12px] rounded-[18px] border border-black/[0.06] bg-white p-[22px] shadow-sm">
              <div>
                <div className="flex items-center gap-[10px]">
                  <h1 className="m-0 text-[22px] font-extrabold text-black">
                    Notifications
                  </h1>
                  <span className="rounded-full bg-[#e53955]/10 px-[10px] py-[3px] text-[12px] font-extrabold text-[#e53955]">
                    {unreadNotificationCount} unread
                  </span>
                </div>
                <p className="mb-0 mt-[4px] text-[13px] text-[#666666]">
                  Stay updated with artists, community posts, fan letters, and event tickets.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-[8px]">
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  disabled={unreadNotificationCount === 0}
                  className="rounded-full bg-[#dffafb] px-[14px] py-[8px] text-[12px] font-bold text-[#008b94] hover:bg-[#c6f3f6] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Mark all as read
                </button>
                <button
                  type="button"
                  onClick={() => void handleClearRead()}
                  className="rounded-full border border-black/10 bg-white px-[14px] py-[8px] text-[12px] font-bold text-[#444444] hover:bg-[#f5f6f8]"
                >
                  Clear read
                </button>
              </div>
            </section>

            {/* Category Tabs */}
            <div className="flex flex-wrap items-center gap-[8px]">
              {CATEGORY_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-full px-[16px] py-[8px] text-[13px] font-bold transition-colors ${
                    activeTab === t.id
                      ? "bg-[#111111] text-white shadow-sm"
                      : "bg-white text-[#555555] ring-1 ring-black/[0.07] hover:bg-[#f2f4f7]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* List Card */}
            <section className="overflow-hidden rounded-[18px] border border-black/[0.06] bg-white shadow-sm">
              {loading && items.length === 0 ? (
                <div className="p-[40px] text-center text-[14px] text-[#888888]">
                  Loading notifications...
                </div>
              ) : items.length === 0 ? (
                <div className="p-[48px] text-center">
                  <p className="m-0 text-[15px] font-bold text-[#333333]">
                    No notifications in this view
                  </p>
                  <p className="mb-0 mt-[6px] text-[13px] text-[#888888]">
                    Try switching category tabs or check back after joining a community.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-black/[0.05]">
                  {items.map((item) => {
                    const isRead = Boolean(item.read ?? item.isRead);
                    const isArtistActor =
                      item.actorRole?.toUpperCase() === "ARTIST" ||
                      item.actorVerified;
                    const href = resolveNotificationHref(item);
                    const initial = (item.actorName || "W")
                      .charAt(0)
                      .toUpperCase();

                    return (
                      <div
                        key={item.id}
                        className={`flex items-start gap-[12px] px-[18px] py-[14px] transition-colors ${
                          !isRead
                            ? isArtistActor
                              ? "bg-[#eefcfd]"
                              : "bg-[#f6fbfd]"
                            : "bg-white hover:bg-[#fafbfc]"
                        }`}
                      >
                        <Link
                          href={href}
                          onClick={() => {
                            if (!isRead) {
                              void handleMarkOneRead(item.id);
                            }
                          }}
                          className="flex min-w-0 flex-1 items-start gap-[12px] text-inherit no-underline"
                        >
                          {item.actorAvatar ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={item.actorAvatar}
                              alt={item.actorName}
                              className="h-[42px] w-[42px] shrink-0 rounded-full object-cover ring-1 ring-black/10"
                            />
                          ) : (
                            <span
                              className={`flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold text-white ${
                                isArtistActor ? "bg-[#00b8c1]" : "bg-[#1d2b44]"
                              }`}
                            >
                              {initial}
                            </span>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-[6px]">
                              <strong className="text-[14px] font-bold text-black">
                                {item.title || item.actorName}
                              </strong>
                              {isArtistActor && (
                                <VerifiedBadgeIcon className="h-[14px] w-[14px] shrink-0" />
                              )}
                              <span className="rounded-full bg-black/[0.05] px-[8px] py-[2px] text-[10px] font-bold text-[#666666]">
                                {item.type.replaceAll("_", " ")}
                              </span>
                              {!isRead && (
                                <span className="h-[8px] w-[8px] rounded-full bg-[#00cbd5]" />
                              )}
                            </div>

                            <p className="mb-0 mt-[4px] text-[13px] leading-[19px] text-[#3f3f3f]">
                              {item.message}
                            </p>

                            <div className="mt-[6px] flex flex-wrap items-center gap-[8px] text-[11px] text-[#888888]">
                              <span>{formatRelativeTime(item.createdAt)}</span>
                              {item.fandomName && (
                                <>
                                  <span>·</span>
                                  <span className="font-bold text-[#008b94]">
                                    {item.fandomName}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </Link>

                        <button
                          type="button"
                          onClick={() => void handleDeleteOne(item.id)}
                          aria-label="Delete notification"
                          className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full text-[#999999] hover:bg-black/[0.06] hover:text-black"
                        >
                          <CloseIcon className="h-[15px] w-[15px]" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {hasMore && (
                <div className="border-t border-black/[0.06] bg-[#fafbfc] p-[14px] text-center">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void loadPage(activeTab, page + 1, true)}
                    className="rounded-full border border-black/15 bg-white px-[20px] py-[8px] text-[13px] font-bold text-black hover:bg-[#f2f4f7] disabled:opacity-50"
                  >
                    {loading ? "Loading..." : "Load more"}
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <WeverseFooter onOpenCookieSettings={openCookieModal} />
    </div>
  );
}
