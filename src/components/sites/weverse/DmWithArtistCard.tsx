"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DmArtistItemDto } from "@/lib/api";
import { DM_BATCHES, type DmArtistChip } from "./data";
import { ArrowLeftIcon, ArrowRightIcon, NextArrowIcon, RefreshIcon } from "./icons";
import { useWeverseApp } from "./WeverseAppProvider";

interface DmWithArtistCardProps {
  onSelectArtist: (artist: DmArtistChip) => void;
  onViewAll: () => void;
}

export function DmWithArtistCard({
  onSelectArtist,
  onViewAll,
}: DmWithArtistCardProps) {
  const { dmArtists, openDmWithArtist } = useWeverseApp();
  const [batchIndex, setBatchIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const hasBackendArtists = dmArtists.length > 0;

  const backendBatches = useMemo(() => {
    if (!hasBackendArtists) return [];
    const chunkSize = 9;
    const chunks: DmArtistItemDto[][] = [];
    for (let i = 0; i < dmArtists.length; i += chunkSize) {
      chunks.push(dmArtists.slice(i, i + chunkSize));
    }
    return chunks;
  }, [dmArtists, hasBackendArtists]);

  const items = hasBackendArtists
    ? null
    : DM_BATCHES[batchIndex % DM_BATCHES.length];
  const beItems = hasBackendArtists
    ? backendBatches[batchIndex % Math.max(1, backendBatches.length)] ?? []
    : [];
  const row1 = items ? items.slice(0, 6) : [];
  const row2 = items ? items.slice(6, 9) : [];
  const beRow1 = beItems.slice(0, 6);
  const beRow2 = beItems.slice(6, 9);

  const syncScrollArrows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollPrev(el.scrollLeft > 4);
    setCanScrollNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncScrollArrows();
    window.addEventListener("resize", syncScrollArrows);
    return () => window.removeEventListener("resize", syncScrollArrows);
  }, [syncScrollArrows, batchIndex]);

  const scrollByAmount = (delta: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  const handleRefresh = () => {
    const batchCount = hasBackendArtists
      ? Math.max(1, backendBatches.length)
      : DM_BATCHES.length;
    setBatchIndex((prev) => (prev + 1) % batchCount);
    if (scrollerRef.current) {
      scrollerRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  };

  const renderBackendArtistChip = (artist: DmArtistItemDto) => {
    const label = artist.stageName;
    const shouldMarquee = label.length >= 14;
    return (
      <div key={`be-${batchIndex}-${artist.artistUserId}`} className="shrink-0">
        <button
          type="button"
          onClick={() => void openDmWithArtist(artist.artistUserId)}
          className="wev-dm-chip"
        >
          <span className="wev-dm-chip-avatar">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={artist.avatar || "/sites/weverse/dm/illit.webp"}
              alt={artist.stageName}
              width={32}
              height={32}
              className="h-full w-full object-cover"
            />
          </span>
          {shouldMarquee ? (
            <span className="wev-marquee-viewport">
              <span className="wev-marquee-track">
                <span className="pr-[22px]">{label}</span>
                <span className="pr-[22px]" aria-hidden="true">
                  {label}
                </span>
              </span>
            </span>
          ) : (
            <span className="truncate">{label}</span>
          )}
        </button>
      </div>
    );
  };

  const renderChip = (artist: DmArtistChip) => {
    const shouldMarquee = artist.marquee || artist.name.length >= 14;
    return (
      <div key={`${batchIndex}-${artist.id}`} className="shrink-0">
        <button
          type="button"
          onClick={() => onSelectArtist(artist)}
          className="wev-dm-chip"
        >
          <span className="wev-dm-chip-avatar">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={artist.avatar}
              alt={artist.name}
              width={32}
              height={32}
              className="h-full w-full object-cover"
            />
          </span>
          {shouldMarquee ? (
            <span className="wev-marquee-viewport">
              <span className="wev-marquee-track">
                <span className="pr-[22px]">{artist.name}</span>
                <span className="pr-[22px]" aria-hidden="true">
                  {artist.name}
                </span>
              </span>
            </span>
          ) : (
            <span className="truncate">{artist.name}</span>
          )}
        </button>
      </div>
    );
  };

  return (
    <section
      aria-label="DM with your Artist"
      className="relative rounded-[16px] bg-white pb-[16px] shadow-[0_6px_28px_rgba(0,0,0,0.10)]"
    >
      <div className="flex items-center justify-between gap-[20px] px-[16px] pb-[12px] pt-[16px]">
        <h2 className="m-0 text-[16px] font-bold leading-[22px] text-black">
          DM with your Artist!
        </h2>
        <button
          type="button"
          onClick={handleRefresh}
          aria-label="Refresh DM artist suggestions"
          className="flex h-[24px] w-[24px] items-center justify-center rounded-full border border-black/10 bg-white text-black transition-colors hover:bg-black/[0.04]"
        >
          <RefreshIcon className="h-[12px] w-[12px]" />
        </button>
      </div>

      {/* Horizontal 2-row scroll container */}
      <div
        ref={scrollerRef}
        onScroll={syncScrollArrows}
        className="wev-no-scrollbar overflow-x-auto overflow-y-hidden"
      >
        <div className="inline-flex min-w-full flex-col gap-[8px]">
          <div className="flex flex-nowrap items-center gap-[8px] px-[16px]">
            {hasBackendArtists
              ? beRow1.map(renderBackendArtistChip)
              : row1.map(renderChip)}
          </div>
          <div className="flex flex-nowrap items-center gap-[8px] px-[16px]">
            {hasBackendArtists
              ? beRow2.map(renderBackendArtistChip)
              : row2.map(renderChip)}
            <div className="shrink-0">
              <button
                type="button"
                onClick={onViewAll}
                className="wev-dm-view-all-chip"
              >
                <span>View All</span>
                <NextArrowIcon className="h-[16px] w-[16px]" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Overflow Left / Right Navigation Buttons (Tablet & Narrow Desktop) */}
      {canScrollPrev && (
        <div className="wev-dm-nav-area" data-dir="prev">
          <button
            type="button"
            onClick={() => scrollByAmount(-280)}
            aria-label="Scroll DM artists left"
            className="pointer-events-auto flex h-[36px] w-[36px] items-center justify-center rounded-full border border-black/10 bg-white text-black shadow-[0_2px_10px_rgba(0,0,0,0.08)] hover:bg-[#f7f8fa]"
          >
            <ArrowLeftIcon className="h-[16px] w-[16px]" />
          </button>
        </div>
      )}
      {canScrollNext && (
        <div className="wev-dm-nav-area" data-dir="next">
          <button
            type="button"
            onClick={() => scrollByAmount(280)}
            aria-label="Scroll DM artists right"
            className="pointer-events-auto flex h-[36px] w-[36px] items-center justify-center rounded-full border border-black/10 bg-white text-black shadow-[0_2px_10px_rgba(0,0,0,0.08)] hover:bg-[#f7f8fa]"
          >
            <ArrowRightIcon className="h-[16px] w-[16px]" />
          </button>
        </div>
      )}
    </section>
  );
}

