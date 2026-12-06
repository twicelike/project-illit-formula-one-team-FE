"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { fandomApi } from "@/lib/api";

interface JoinCommunityNicknameModalProps {
  open: boolean;
  mode: "join" | "edit";
  fandomId: number;
  fandomName: string;
  bannerUrl?: string | null;
  initialNickname?: string | null;
  onClose: () => void;
  onSubmit: (nickname: string) => Promise<void>;
}

export function JoinCommunityNicknameModal({
  open,
  mode,
  fandomId,
  fandomName,
  bannerUrl,
  initialNickname,
  onClose,
  onSubmit,
}: JoinCommunityNicknameModalProps) {
  const [nickname, setNickname] = useState("");
  const [availability, setAvailability] = useState<{
    status: "idle" | "checking" | "available" | "unavailable";
    message: string | null;
  }>({ status: "idle", message: null });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setNickname(initialNickname?.trim() || "");
    setAvailability({ status: "idle", message: null });
    setSubmitError(null);
    setSubmitting(false);
  }, [open, fandomId, initialNickname]);

  useEffect(() => {
    if (!open) return;
    const trimmed = nickname.trim();
    setSubmitError(null);

    if (!trimmed) {
      setAvailability({ status: "idle", message: null });
      return;
    }
    if (trimmed.length < 2 || trimmed.length > 30) {
      setAvailability({
        status: "unavailable",
        message: "Nickname must be between 2 and 30 characters.",
      });
      return;
    }

    let cancelled = false;
    setAvailability({ status: "checking", message: "Checking availability..." });

    const timer = window.setTimeout(async () => {
      try {
        const res = await fandomApi.checkNicknameAvailability(fandomId, trimmed);
        if (cancelled) return;
        if (res.available) {
          setAvailability({
            status: "available",
            message: `Available in ${fandomName}`,
          });
        } else {
          setAvailability({
            status: "unavailable",
            message:
              res.reason || "This nickname cannot be used in this community.",
          });
        }
      } catch {
        if (!cancelled) {
          setAvailability({ status: "idle", message: null });
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, nickname, fandomId, fandomName]);

  if (!open) return null;

  const trimmed = nickname.trim();
  const isLengthValid = trimmed.length >= 2 && trimmed.length <= 30;
  const isBlockedByAvailability = availability.status === "unavailable";
  const canSubmit =
    !submitting &&
    isLengthValid &&
    availability.status !== "checking" &&
    !isBlockedByAvailability;

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(trimmed);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not save your nickname."
      );
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        mode === "join"
          ? `Set nickname for ${fandomName}`
          : `Change nickname for ${fandomName}`
      }
      className="fixed inset-0 z-[165] flex items-center justify-center bg-black/50 px-[16px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] overflow-hidden rounded-[18px] bg-white shadow-[0_20px_56px_rgba(0,0,0,0.28)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#f0f0f3] px-[20px] py-[16px]">
          <div className="flex items-center gap-[12px] min-w-0">
            {bannerUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={bannerUrl}
                alt={fandomName}
                className="h-[36px] w-[36px] shrink-0 rounded-full object-cover border border-[#ececef]"
              />
            )}
            <div className="min-w-0">
              <p className="m-0 text-[11px] font-semibold uppercase tracking-wide text-[#00a8b1]">
                {fandomName}
              </p>
              <h2 className="m-0 truncate text-[16px] font-bold text-[#111111]">
                {mode === "join"
                  ? "Choose your community nickname"
                  : "Edit community nickname"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close nickname dialog"
            className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full text-[#666666] transition-colors hover:bg-[#f2f3f6] hover:text-[#111111]"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="px-[20px] pb-[22px] pt-[16px]">
          <p className="m-0 text-[13px] leading-[19px] text-[#555555]">
            This nickname is used for your posts, comments, live chat, and{" "}
            {fandomName} DM broadcasts. Other communities keep their own
            independent nicknames.
          </p>

          <label
            htmlFor="community-nickname-input"
            className="mt-[14px] block text-[12px] font-semibold text-[#222222]"
          >
            Nickname (2-30 characters)
          </label>
          <input
            id="community-nickname-input"
            type="text"
            value={nickname}
            maxLength={30}
            autoFocus
            placeholder={`e.g., ${fandomName} Fan`}
            onChange={(e) => setNickname(e.target.value)}
            className="mt-[6px] h-[44px] w-full rounded-[10px] border border-[#d9dde4] bg-[#fafbfc] px-[14px] text-[14px] text-[#111111] outline-none transition-colors focus:border-[#00cbd5] focus:bg-white"
          />

          <div className="mt-[8px] flex min-h-[18px] items-center justify-between text-[12px]">
            <span
              className={
                availability.status === "available"
                  ? "font-medium text-[#008c7a]"
                  : availability.status === "unavailable"
                  ? "font-medium text-[#d93848]"
                  : "text-[#777777]"
              }
            >
              {availability.message ?? ""}
            </span>
            <span className="text-[#888888]">{trimmed.length}/30</span>
          </div>

          {submitError && (
            <p className="mt-[10px] rounded-[8px] bg-[#fff2f3] px-[12px] py-[8px] text-[12px] font-medium text-[#d93848]">
              {submitError}
            </p>
          )}

          <div className="mt-[18px] grid grid-cols-2 gap-[10px]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-[44px] rounded-[10px] border border-[#e0e3e9] bg-white text-[14px] font-semibold text-[#222222] transition-colors hover:bg-[#f6f7f9] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="h-[44px] rounded-[10px] bg-[#00cbd5] text-[14px] font-bold text-white transition-colors hover:bg-[#00b6bf] disabled:cursor-not-allowed disabled:bg-[#bce8eb]"
            >
              {submitting
                ? "Saving..."
                : mode === "join"
                ? "Join community"
                : "Save nickname"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
