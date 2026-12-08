"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  eventApi,
  getStoredTokens,
  resolveSlugForFandomName,
  type EventApplicationDto,
  type EventDto,
} from "@/lib/api";
import { GLOBAL_NOTICES, type CommunityNotice } from "./community-data";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  DmMessageIcon,
  MenuIcon,
  ShareIcon,
  WeverseMarkSquareIcon,
} from "./icons";
import { SearchCommunitiesDrawer } from "./SearchCommunitiesDrawer";
import { NotificationBellButton } from "./NotificationBellButton";
import { useWeverseApp } from "./WeverseAppProvider";
import { WeverseFooter } from "./WeverseFooter";
import { WeverseGlobalMenuDrawer } from "./WeverseGlobalMenuDrawer";

function formatEventDate(iso?: string | null): string {
  if (!iso) return "TBA";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getEventTypeBadgeStyle(type?: string | null): {
  bg: string;
  text: string;
  label: string;
} {
  const upper = (type || "NOTICE").toUpperCase();
  switch (upper) {
    case "FANSIGN":
      return { bg: "bg-[#fce8ee]", text: "text-[#d6335a]", label: "FANSIGN" };
    case "CONCERT":
      return { bg: "bg-[#f3e8ff]", text: "text-[#7c3aed]", label: "CONCERT" };
    case "GIVEAWAY":
      return {
        bg: "bg-[#fff3e0]",
        text: "text-[#d97706]",
        label: "GIVEAWAY",
      };
    default:
      return { bg: "bg-[#dffafb]", text: "text-[#008b94]", label: "NOTICE" };
  }
}

export function NoticeDetailClient({
  notice,
  eventId,
}: {
  notice: CommunityNotice;
  eventId?: number | null;
}) {
  const router = useRouter();
  const {
    user,
    openDmArtistList,
    openLoginModal,
    openCookieModal,
    showToast,
  } = useWeverseApp();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [beEvent, setBeEvent] = useState<EventDto | null>(null);
  const [recentEvents, setRecentEvents] = useState<EventDto[]>([]);
  const [loadingEvent, setLoadingEvent] = useState<boolean>(Boolean(eventId));
  const [applying, setApplying] = useState(false);
  const [myTicket, setMyTicket] = useState<EventApplicationDto | null>(null);

  const loadEventData = useCallback(async () => {
    try {
      const listPage = await eventApi.listEvents({ size: 20 }).catch(() => null);
      const allEvents = listPage?.items ?? listPage?.content ?? [];
      setRecentEvents(allEvents);

      if (eventId != null) {
        setLoadingEvent(true);
        const detail = await eventApi.getEventDetail(eventId);
        setBeEvent(detail);
        setMyTicket(detail.myApplication ?? null);
      } else if (allEvents.length > 0) {
        const matched =
          allEvents.find((e) =>
            e.title.toLowerCase().includes(notice.title.toLowerCase().slice(0, 18))
          ) ?? null;
        if (matched) {
          const detail = await eventApi
            .getEventDetail(matched.id)
            .catch(() => matched);
          setBeEvent(detail);
          setMyTicket(detail.myApplication ?? null);
        }
      }
    } catch {
      // Fallback to static notice if event not found
    } finally {
      setLoadingEvent(false);
    }
  }, [eventId, notice.title]);

  useEffect(() => {
    void loadEventData();
  }, [loadEventData, user?.id]);

  const handleApplyForEvent = async () => {
    if (!user) {
      openLoginModal(() => {
        void handleApplyForEvent();
      });
      return;
    }
    if (!beEvent) return;

    setApplying(true);
    try {
      const ticket = await eventApi.applyForEvent(beEvent.id);
      setMyTicket(ticket);
      setBeEvent((prev) =>
        prev
          ? {
              ...prev,
              registeredCount: (prev.registeredCount ?? 0) + 1,
              remainingCapacity:
                prev.remainingCapacity != null
                  ? Math.max(0, prev.remainingCapacity - 1)
                  : null,
              myApplication: ticket,
            }
          : prev
      );
      showToast(`Registered successfully! Ticket code: ${ticket.ticketCode}`);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Could not submit event application"
      );
    } finally {
      setApplying(false);
    }
  };

  const handleShare = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    showToast("Notice link copied to clipboard!");
  };

  const handleCta = () => {
    if (notice.ctaType === "dm") {
      openDmArtistList(notice.artistName);
      return;
    }
    if (notice.ctaType === "shop") {
      router.push(
        notice.id === "black-friday-2026"
          ? "/shop?promo=black-friday"
          : `/shop?artist=${notice.artistSlug}`
      );
      return;
    }
    router.push(`/${notice.artistSlug}`);
  };

  const displayTitle = beEvent?.title || notice.title;
  const displayDate = beEvent
    ? formatEventDate(beEvent.createdAt)
    : notice.date;
  const typeBadge = getEventTypeBadgeStyle(beEvent?.type);
  const effectiveCommunityName = beEvent?.fandomName || notice.artistName;
  const effectiveCommunitySlug = beEvent?.fandomName
    ? resolveSlugForFandomName(beEvent.fandomName)
    : notice.artistSlug;

  const capacity = beEvent?.capacity ?? null;
  const registeredCount = beEvent?.registeredCount ?? 0;
  const remainingSpots =
    capacity != null && capacity > 0
      ? Math.max(0, capacity - registeredCount)
      : null;
  const progressPercent =
    capacity != null && capacity > 0
      ? Math.min(100, Math.round((registeredCount / capacity) * 100))
      : 0;

  return (
    <div className="min-h-screen bg-white text-black">
      {/* Community-style 56px Top Header */}
      <header className="wev-header border-b border-black/[0.05]">
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-[40px] w-[40px] items-center justify-center rounded-[8px] text-black hover:bg-black/[0.04]"
          >
            <MenuIcon className="h-[24px] w-[24px]" />
          </button>
          <Link
            href="/"
            aria-label="Back to IllitOne Home"
            className="flex items-center text-black no-underline hover:opacity-80"
          >
            <WeverseMarkSquareIcon className="h-[28px] w-[28px]" />
          </Link>
          <Link
            href={`/${effectiveCommunitySlug}`}
            className="text-[19px] font-extrabold leading-[24px] text-black no-underline hover:underline"
          >
            {effectiveCommunityName}
          </Link>
        </div>

        <div className="flex items-center gap-[4px]">
          <NotificationBellButton variant="light" />
          <button
            type="button"
            onClick={() => openDmArtistList(effectiveCommunityName)}
            aria-label="Open IllitOne DM"
            className="flex h-[40px] w-[40px] items-center justify-center rounded-[8px] text-black hover:bg-black/[0.04]"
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

      {/* 2-Column Notice & Event Detail Layout */}
      <div className="pt-[56px] max-[673px]:pt-[48px]">
        <main className="mx-auto grid max-w-[1100px] grid-cols-[minmax(0,2fr)_minmax(310px,1fr)] items-start gap-[32px] px-[20px] pb-[64px] pt-[36px] max-[900px]:grid-cols-1 max-[673px]:px-[16px] max-[673px]:pt-[24px]">
          {/* Left Article & Event Registration Box */}
          <article className="min-w-0">
            {loadingEvent ? (
              <div className="rounded-[16px] bg-[#f7f8fa] p-[40px] text-center text-[14px] text-[#8e8e8e]">
                Loading official notice and event details...
              </div>
            ) : (
              <>
                <div className="mb-[10px] flex flex-wrap items-center gap-[8px]">
                  <span
                    className={`rounded-full px-[12px] py-[4px] text-[11px] font-extrabold ${typeBadge.bg} ${typeBadge.text}`}
                  >
                    {typeBadge.label}
                  </span>
                  {beEvent && (
                    <Link
                      href={`/${effectiveCommunitySlug}`}
                      className="rounded-full bg-[#121c2e] px-[12px] py-[4px] text-[11px] font-extrabold text-[#00cbd5] no-underline hover:opacity-90"
                    >
                      {beEvent.fandomName
                        ? `${beEvent.fandomName} Community`
                        : "Global Platform Event"}
                    </Link>
                  )}
                  {beEvent && (
                    <span
                      className={`rounded-full px-[10px] py-[4px] text-[11px] font-extrabold ${
                        beEvent.applicationOpen
                          ? "bg-[#dcfce7] text-[#15803d]"
                          : "bg-[#f2f4f8] text-[#666666]"
                      }`}
                    >
                      {beEvent.applicationOpen
                        ? "● Registration Open"
                        : "Registration Closed"}
                    </span>
                  )}
                </div>

                <div className="flex items-start justify-between gap-[16px]">
                  <h1 className="m-0 text-[24px] font-extrabold leading-[33px] tracking-[-0.01em] text-black max-[673px]:text-[20px] max-[673px]:leading-[28px]">
                    {displayTitle}
                  </h1>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Share notice"
                    className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-black/10 text-black hover:bg-black/[0.04]"
                  >
                    <ShareIcon className="h-[18px] w-[18px]" />
                  </button>
                </div>

                <div className="mt-[10px] flex flex-wrap items-center gap-[10px] border-b border-black/[0.06] pb-[18px] text-[13px] text-[#8e8e8e]">
                  <span>{displayDate}</span>
                  <span>·</span>
                  <span>
                    Published by {beEvent?.adminName || "IllitOne Official"}
                  </span>
                  <span>·</span>
                  <Link
                    href={`/${effectiveCommunitySlug}`}
                    className="font-semibold text-[#00b8c1] no-underline hover:underline"
                  >
                    {effectiveCommunityName} Community
                  </Link>
                </div>

                {/* Live Event Registration & Capacity Panel */}
                {beEvent && (
                  <section className="mt-[22px] rounded-[18px] border-2 border-[#00cbd5]/60 bg-[#f7fafc] p-[22px] shadow-[0_4px_20px_rgba(0,203,213,0.08)]">
                    <div className="flex flex-wrap items-center justify-between gap-[12px]">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#008b94]">
                          OFFICIAL EVENT PARTICIPATION &amp; TICKET LOTTERY
                        </span>
                        <h2 className="m-0 mt-[2px] text-[18px] font-extrabold text-black">
                          Event Schedule &amp; Spot Availability
                        </h2>
                      </div>

                      {capacity != null && capacity > 0 && (
                        <div className="rounded-full bg-white px-[14px] py-[6px] text-[13px] font-extrabold text-black shadow-sm">
                          Registered:{" "}
                          <span className="text-[#008b94]">
                            {registeredCount}
                          </span>{" "}
                          / {capacity}
                          {remainingSpots != null && (
                            <span className="ml-[6px] text-[11px] font-bold text-[#666666]">
                              ({remainingSpots} left)
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Capacity Progress Bar */}
                    {capacity != null && capacity > 0 && (
                      <div className="mt-[14px]">
                        <div className="h-[10px] w-full overflow-hidden rounded-full bg-[#e2e8f0]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#00cbd5] to-[#009ba3] transition-all duration-300"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                        <div className="mt-[6px] flex items-center justify-between text-[11px] font-semibold text-[#666666]">
                          <span>{progressPercent}% capacity filled</span>
                          <span>
                            {remainingSpots === 0
                              ? "Fully Booked"
                              : `${remainingSpots} spots remaining`}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Schedule Grid */}
                    <div className="mt-[16px] grid grid-cols-2 gap-[12px] max-[600px]:grid-cols-1">
                      <div className="rounded-[12px] bg-white p-[12px] shadow-sm">
                        <span className="block text-[11px] font-bold uppercase text-[#8e8e8e]">
                          Application Window
                        </span>
                        <strong className="mt-[2px] block text-[13px] font-bold text-black">
                          {formatEventDate(beEvent.applyStartTime)} —{" "}
                          {formatEventDate(beEvent.applyEndTime)}
                        </strong>
                      </div>
                      <div className="rounded-[12px] bg-white p-[12px] shadow-sm">
                        <span className="block text-[11px] font-bold uppercase text-[#8e8e8e]">
                          Event Date &amp; Time
                        </span>
                        <strong className="mt-[2px] block text-[13px] font-bold text-black">
                          {formatEventDate(beEvent.eventStartTime)} —{" "}
                          {formatEventDate(beEvent.eventEndTime)}
                        </strong>
                      </div>
                    </div>

                    {/* Digital Electronic Ticket Card (shown when user has registered) */}
                    {myTicket ? (
                      <div className="mt-[18px] overflow-hidden rounded-[16px] border-2 border-[#00cbd5] bg-[#121c2e] p-[20px] text-white shadow-lg">
                        <div className="flex flex-wrap items-center justify-between gap-[12px] border-b border-white/10 pb-[12px]">
                          <div className="flex items-center gap-[8px]">
                            <CheckCircleIcon className="h-[20px] w-[20px] text-[#00cbd5]" />
                            <strong className="text-[15px] font-extrabold text-white">
                              IllitOne Electronic Event Pass
                            </strong>
                          </div>
                          <span
                            className={`rounded-full px-[12px] py-[4px] text-[11px] font-extrabold ${
                              myTicket.status === "APPROVED"
                                ? "bg-[#00cbd5] text-white"
                                : myTicket.status === "REJECTED"
                                  ? "bg-[#fe5b58] text-white"
                                  : "bg-[#f59e0b] text-white"
                            }`}
                          >
                            {myTicket.status === "APPROVED"
                              ? "APPROVED PASS"
                              : myTicket.status === "REJECTED"
                                ? "NOT SELECTED"
                                : "PENDING REVIEW"}
                          </span>
                        </div>

                        <div className="mt-[14px] flex flex-wrap items-center justify-between gap-[14px]">
                          <div>
                            <span className="block text-[11px] text-white/70">
                              Ticket Holder
                            </span>
                            <strong className="text-[15px] font-bold text-white">
                              {myTicket.userName || user?.nickname}
                            </strong>
                            <span className="mt-[4px] block text-[11px] text-white/70">
                              Issued on {formatEventDate(myTicket.createdAt)}
                            </span>
                          </div>

                          <div className="rounded-[12px] border border-[#00cbd5]/50 bg-[#1d2b44] px-[18px] py-[10px] text-right">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#00cbd5]">
                              TICKET CODE
                            </span>
                            <strong className="font-mono text-[18px] font-extrabold tracking-wider text-white">
                              {myTicket.ticketCode}
                            </strong>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-[18px]">
                        <button
                          type="button"
                          disabled={applying || !beEvent.applicationOpen}
                          onClick={() => void handleApplyForEvent()}
                          className="inline-flex h-[48px] w-full items-center justify-center rounded-full bg-[#00cbd5] px-[24px] text-[15px] font-extrabold text-white shadow-md transition-colors hover:bg-[#00b8c1] disabled:cursor-not-allowed disabled:bg-[#cbd5e1]"
                        >
                          {applying
                            ? "Generating Electronic Ticket..."
                            : beEvent.applicationOpen
                              ? "Apply for Event / Claim Electronic Ticket"
                              : remainingSpots === 0
                                ? "Event Capacity Full"
                                : "Registration Window Closed"}
                        </button>
                      </div>
                    )}
                  </section>
                )}

                {/* Notice / Event Body Content */}
                <div className="mt-[24px] space-y-[22px] text-[15px] leading-[25px] text-[#222222]">
                  <p className="m-0 whitespace-pre-line">
                    {beEvent?.description || notice.intro}
                  </p>

                  {notice.sections.map((section) => (
                    <div key={section.heading} className="space-y-[6px]">
                      <strong className="block text-[15px] font-bold text-black">
                        {section.heading}
                      </strong>
                      {section.lines.map((line, i) => (
                        <p key={i} className="m-0 text-[#333333]">
                          {line}
                        </p>
                      ))}
                    </div>
                  ))}

                  {notice.notes.length > 0 && (
                    <div className="rounded-[12px] bg-[#fff5f5] p-[16px]">
                      <strong className="block text-[14px] font-bold text-[#ff3b30]">
                        * Please Note (Event Participation Rules)
                      </strong>
                      <ul className="m-0 mt-[8px] list-none space-y-[6px] p-0 text-[13px] leading-[20px] text-[#d92d20]">
                        {notice.notes.map((note, idx) => (
                          <li key={idx}>{note}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {!beEvent && (
                  <div className="mt-[32px]">
                    <button
                      type="button"
                      onClick={handleCta}
                      className="inline-flex h-[50px] w-full items-center justify-center rounded-full bg-[#00cbd5] px-[24px] text-[15px] font-extrabold text-white transition-colors hover:bg-[#00b8c1]"
                    >
                      {notice.ctaLabel}
                    </button>
                  </div>
                )}
              </>
            )}
          </article>

          {/* Right Sticky Recent Notices & Events Card */}
          <aside className="sticky top-[80px] rounded-[16px] border border-[#ebedf2] bg-white p-[20px] max-[900px]:static">
            <div className="flex items-center justify-between border-b border-black/[0.05] pb-[12px]">
              <strong className="text-[16px] font-bold text-black">
                Official Notices &amp; Events
              </strong>
              <Link
                href={`/${notice.artistSlug}`}
                className="inline-flex items-center gap-[2px] text-[12px] font-semibold text-[#666666] no-underline hover:text-black"
              >
                <span>Community</span>
                <ArrowRightIcon className="h-[13px] w-[13px]" />
              </Link>
            </div>

            <ul className="m-0 mt-[8px] list-none divide-y divide-black/[0.05] p-0">
              {recentEvents.map((ev) => {
                const isCurrent = beEvent?.id === ev.id;
                const bStyle = getEventTypeBadgeStyle(ev.type);
                return (
                  <li key={`ev-side-${ev.id}`}>
                    <Link
                      href={`/notice/${ev.id}`}
                      className={`block py-[12px] no-underline transition-colors ${
                        isCurrent
                          ? "text-[#00b8c1]"
                          : "text-[#111111] hover:text-[#00b8c1]"
                      }`}
                    >
                      <div className="mb-[4px] flex items-center justify-between gap-[6px]">
                        <span
                          className={`rounded-full px-[8px] py-[2px] text-[9px] font-extrabold ${bStyle.bg} ${bStyle.text}`}
                        >
                          {bStyle.label}
                        </span>
                        {ev.capacity != null && (
                          <span className="text-[10px] font-bold text-[#008b94]">
                            {ev.registeredCount}/{ev.capacity} spots
                          </span>
                        )}
                      </div>
                      <span
                        className={`line-clamp-2 block text-[13px] leading-[19px] ${
                          isCurrent ? "font-extrabold" : "font-semibold"
                        }`}
                      >
                        {ev.title}
                      </span>
                      <span className="mt-[4px] block text-[11px] text-[#8e8e8e]">
                        {formatEventDate(ev.createdAt)}
                      </span>
                    </Link>
                  </li>
                );
              })}

              {recentEvents.length === 0 &&
                GLOBAL_NOTICES.map((item) => {
                  const isCurrent = item.id === notice.id;
                  return (
                    <li key={item.id}>
                      <Link
                        href={`/notice/${item.id}`}
                        className={`block py-[12px] no-underline transition-colors ${
                          isCurrent
                            ? "text-[#00b8c1]"
                            : "text-[#111111] hover:text-[#00b8c1]"
                        }`}
                      >
                        <div className="flex items-start gap-[6px]">
                          <span
                            className={`line-clamp-2 flex-1 text-[13px] leading-[19px] ${
                              isCurrent ? "font-bold" : "font-medium"
                            }`}
                          >
                            {item.title}
                          </span>
                          {item.isNew && (
                            <span className="mt-[2px] inline-flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full bg-[#fe5b58] text-[9px] font-bold text-white">
                              N
                            </span>
                          )}
                        </div>
                        <span className="mt-[4px] block text-[11px] text-[#8e8e8e]">
                          {item.artistName} · {item.shortDate}
                        </span>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </aside>
        </main>

        <WeverseFooter onOpenCookieSettings={openCookieModal} />
      </div>
    </div>
  );
}
