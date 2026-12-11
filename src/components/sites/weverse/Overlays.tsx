"use client";

import Link from "next/link";
import { useState } from "react";
import { BLACK_FRIDAY_POPUP, COOKIE_CATEGORIES } from "./data";
import {
  DEV_TEST_ACCOUNTS,
  getDevQuickLoginPassword,
  isDevQuickLoginEnabled,
  type DevTestAccountPreset,
} from "./dev-test-accounts";
import { ChevronDownIcon, CloseIcon, WeverseWordmarkIcon } from "./icons";

interface BlackFridayModalProps {
  open: boolean;
  onClose: () => void;
  onDismissForever: () => void;
}

export function BlackFridayModal({
  open,
  onClose,
  onDismissForever,
}: BlackFridayModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="2026 Black Friday Promotion"
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-black/60 px-[24px] py-[24px]"
    >
      <div className="flex w-full max-w-[390px] flex-col items-center">
        <div className="relative w-full overflow-hidden rounded-[16px] bg-[#021329] shadow-[0_16px_48px_rgba(0,0,0,0.4)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BLACK_FRIDAY_POPUP.image}
            alt="2026 Black Friday Promotion 11.20 - 12.04"
            width={BLACK_FRIDAY_POPUP.width}
            height={BLACK_FRIDAY_POPUP.height}
            className="block h-auto max-h-[74vh] w-full object-cover"
          />
          <Link
            href={BLACK_FRIDAY_POPUP.landingUrl}
            onClick={onClose}
            className="absolute bottom-[20px] left-[20px] right-[20px] flex h-[52px] items-center justify-center rounded-[8px] text-[16px] font-bold leading-[22px] no-underline transition-opacity hover:opacity-90"
            style={{
              backgroundColor: BLACK_FRIDAY_POPUP.buttonColor,
              color: BLACK_FRIDAY_POPUP.buttonTextColor,
            }}
          >
            {BLACK_FRIDAY_POPUP.buttonText}
          </Link>
        </div>

        <div className="mt-[16px] flex items-center justify-center gap-[18px] text-[15px] font-medium leading-[21px] text-white">
          <button
            type="button"
            onClick={onDismissForever}
            className="bg-transparent p-0 text-white hover:underline"
          >
            Don&apos;t show again
          </button>
          <span aria-hidden="true" className="h-[12px] w-[1px] bg-white/30" />
          <button
            type="button"
            onClick={onClose}
            className="bg-transparent p-0 text-white hover:underline"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

interface CookieConsentBarProps {
  open: boolean;
  onRefuse: () => void;
  onCustomize: () => void;
  onAcceptAll: () => void;
}

export function CookieConsentBar({
  open,
  onRefuse,
  onCustomize,
  onAcceptAll,
}: CookieConsentBarProps) {
  if (!open) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed bottom-0 left-0 right-0 z-[130] w-full bg-[#111111ed]"
    >
      <div className="mx-auto flex min-h-[50px] w-full items-center justify-between gap-[16px] px-[50px] py-[8px] max-[900px]:flex-col max-[900px]:items-start max-[900px]:px-[16px] max-[900px]:py-[12px]">
        <p className="m-0 text-[13px] font-normal leading-[18px] text-[#e4e4e4]">
          Please allow IllitOne to collect cookies for a smooth experience with
          auto login!{" "}
          <Link href="/policies/cookie" className="text-[#e4e4e4] underline">
            (More)
          </Link>
        </p>

        <div className="flex shrink-0 flex-wrap items-center">
          <button
            type="button"
            onClick={onRefuse}
            className="mr-[30px] h-[32px] bg-transparent p-0 text-[12px] font-light leading-[14px] text-[#c8c8c8] underline max-[673px]:mr-[14px]"
          >
            Refuse and continue
          </button>
          <button
            type="button"
            onClick={onCustomize}
            className="h-[32px] rounded-[16px] bg-[#3a3a3a] px-[16px] text-[12px] font-bold leading-[14px] tracking-[-0.33px] text-[#e4e4e4] transition-colors hover:bg-[#4a4a4a]"
          >
            Customize
          </button>
          <button
            type="button"
            onClick={onAcceptAll}
            className="ml-[6px] h-[32px] rounded-[16px] bg-[#3a3a3a] px-[16px] text-[12px] font-bold leading-[14px] tracking-[-0.33px] text-[#08ccca] transition-colors hover:bg-[#4a4a4a]"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}

interface CookieCustomizeModalProps {
  open: boolean;
  onClose: () => void;
  onSave: () => void;
}

export function CookieCustomizeModal({
  open,
  onClose,
  onSave,
}: CookieCustomizeModalProps) {
  const [expandedKey, setExpandedKey] = useState<string | null>("essential");
  const [consents, setConsents] = useState<Record<string, boolean>>({
    analytics: false,
    functional: false,
    advertising: false,
  });

  if (!open) return null;

  const allSelected =
    consents.analytics && consents.functional && consents.advertising;

  const toggleAll = () => {
    const next = !allSelected;
    setConsents({
      analytics: next,
      functional: next,
      advertising: next,
    });
  };

  const handleDisagreeAll = () => {
    setConsents({
      analytics: false,
      functional: false,
      advertising: false,
    });
    onSave();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Consent to Collection of Cookies"
      className="fixed inset-0 z-[140] flex flex-col items-center justify-center bg-black/60 px-[16px] py-[24px]"
    >
      <div className="w-full max-w-[520px] rounded-[14px] bg-white px-[34px] pb-[28px] pt-[30px] shadow-[0_16px_48px_rgba(0,0,0,0.3)] max-[673px]:px-[20px]">
        <h2 className="m-0 text-center text-[20px] font-bold leading-[30px] text-black">
          Consent to Collection of Cookies
        </h2>
        <p className="mb-0 mt-[14px] text-center text-[15px] leading-[23px] text-[#111111]">
          Please allow IllitOne to collect cookies for a better experience!
        </p>

        <div className="mt-[22px] flex items-center justify-between border-b border-[#ebedf2] pb-[14px]">
          <label className="flex cursor-pointer items-center gap-[12px] text-[15px] font-medium text-black">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleAll}
              className="h-[18px] w-[18px] rounded-[3px] border border-[#cccccc] accent-[#08ccca]"
            />
            <span>Accept All</span>
          </label>
          <ChevronDownIcon className="h-[16px] w-[16px] text-[#282828]" />
        </div>

        <div className="mt-[8px] max-h-[300px] overflow-y-auto">
          {COOKIE_CATEGORIES.map((category) => {
            const isOpen = expandedKey === category.key;
            const checked = category.required || Boolean(consents[category.key]);
            return (
              <div key={category.key} className="py-[10px]">
                <div className="flex items-center justify-between gap-[12px]">
                  <div className="flex items-center gap-[12px]">
                    {category.required ? (
                      <span
                        aria-label="Essential cookies always active"
                        className="flex h-[18px] w-[18px] items-center justify-center text-[#08ccca]"
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                        >
                          <path
                            d="M3 8.2L6.5 11.7L13 4.5"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    ) : (
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setConsents((prev) => ({
                            ...prev,
                            [category.key]: !prev[category.key],
                          }))
                        }
                        aria-label={category.title}
                        className="h-[18px] w-[18px] rounded-[3px] border border-[#cccccc] accent-[#08ccca]"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedKey(isOpen ? null : category.key)
                      }
                      className="bg-transparent p-0 text-left text-[15px] font-medium text-black"
                    >
                      {category.title}
                    </button>
                  </div>

                  <div className="flex items-center gap-[8px]">
                    {category.required && (
                      <span className="text-[13px] font-medium text-[#08ccca]">
                        Required
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedKey(isOpen ? null : category.key)
                      }
                      aria-label={`Toggle ${category.title} description`}
                      aria-expanded={isOpen}
                      className="flex h-[24px] w-[24px] items-center justify-center bg-transparent p-0 text-[#282828]"
                    >
                      <ChevronDownIcon
                        className={`h-[16px] w-[16px] transition-transform ${isOpen ? "rotate-180" : ""
                          }`}
                      />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <p className="mb-0 mt-[10px] max-h-[112px] overflow-y-auto pl-[30px] pr-[8px] text-[13px] leading-[20px] text-[#666666]">
                    {category.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-[24px] grid grid-cols-2 gap-[12px] pt-[8px]">
          <button
            type="button"
            onClick={handleDisagreeAll}
            className="h-[46px] rounded-[8px] bg-white text-[15px] font-bold text-[#111111] transition-colors hover:bg-[#f7f8fa]"
          >
            Disagree All
          </button>
          <button
            type="button"
            onClick={onSave}
            className="h-[46px] rounded-[8px] bg-white text-[15px] font-bold text-[#08ccca] transition-colors hover:bg-[#f0fcfc]"
          >
            Save
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-[18px] bg-transparent p-0 text-[15px] font-medium text-white underline"
      >
        Close
      </button>
    </div>
  );
}

interface LoginPromptModalProps {
  open: boolean;
  onClose: () => void;
  onConfirmLogin: (nickname?: string) => void;
  onAuthLogin?: (input: { email: string; password: string }) => Promise<void>;
  onAuthRegister?: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<void>;
}

export function LoginPromptModal({
  open,
  onClose,
  onConfirmLogin,
  onAuthLogin,
  onAuthRegister,
}: LoginPromptModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!open) return null;

  const switchMode = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setErrorMessage(null);
  };

  const demoLoginEnabled = isDevQuickLoginEnabled();

  const fillQuickAccount = (presetEmail: string) => {
    if (!demoLoginEnabled) return;
    const demoPass = getDevQuickLoginPassword();
    setMode("login");
    setEmail(presetEmail);
    setPassword(demoPass);
    setErrorMessage(null);
  };

  const quickLoginAs = async (preset: DevTestAccountPreset) => {
    if (!demoLoginEnabled) return;
    const demoPass = getDevQuickLoginPassword();
    setMode("login");
    setEmail(preset.email);
    setPassword(demoPass);
    setErrorMessage(null);

    if (onAuthLogin) {
      setSubmitting(true);
      try {
        await onAuthLogin({
          email: preset.email,
          password: demoPass,
        });
        setPassword("");
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Quick sign in failed. Please check backend connection."
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    onConfirmLogin(preset.label);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (mode === "register") {
      const trimmedName = name.trim();
      if (trimmedName.length < 2) {
        setErrorMessage("Nickname must be at least 2 characters.");
        return;
      }
      if (password.length < 8) {
        setErrorMessage("Password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match.");
        return;
      }

      if (onAuthRegister) {
        setSubmitting(true);
        try {
          await onAuthRegister({
            name: trimmedName,
            email: trimmedEmail,
            password,
          });
          setPassword("");
          setConfirmPassword("");
        } catch (err) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Registration failed. Please try again."
          );
        } finally {
          setSubmitting(false);
        }
        return;
      }

      onConfirmLogin(trimmedName);
      return;
    }

    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    if (onAuthLogin) {
      setSubmitting(true);
      try {
        await onAuthLogin({
          email: trimmedEmail,
          password,
        });
        setPassword("");
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Sign in failed. Please check your credentials."
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    onConfirmLogin(trimmedEmail.split("@")[0] || "IllitOne Fan");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Log in to IllitOne"
      className="fixed inset-0 z-[160] flex items-center justify-center bg-black/50 px-[16px] py-[20px]"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-[430px] overflow-y-auto rounded-[18px] bg-white p-[28px] text-center shadow-[0_16px_48px_rgba(0,0,0,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close login dialog"
          className="absolute right-[14px] top-[14px] flex h-[32px] w-[32px] items-center justify-center rounded-full text-[#666666] hover:bg-black/[0.04]"
        >
          <CloseIcon className="h-[18px] w-[18px]" />
        </button>

        <div className="mx-auto mb-[14px] flex justify-center text-black">
          <WeverseWordmarkIcon className="h-[22px] w-[104px]" />
        </div>
        <h2 className="m-0 text-[18px] font-bold leading-[24px] text-black">
          {mode === "login"
            ? "IllitOne Account Sign In"
            : "Create Your IllitOne Account"}
        </h2>
        <p className="mb-0 mt-[6px] text-[13px] leading-[19px] text-[#666666]">
          {mode === "login"
            ? "Sign in with your IllitOne account to join communities, publish posts, comment, and send fan letters."
            : "Register a new account to join artist communities and interact with idols."}
        </p>

        {/* Login / Register Mode Switcher */}
        <div className="mt-[16px] grid grid-cols-2 rounded-[10px] bg-[#f2f4f8] p-[4px]">
          <button
            type="button"
            onClick={() => switchMode("login")}
            className={`h-[34px] rounded-[7px] text-[13px] font-bold transition-colors ${
              mode === "login"
                ? "bg-white text-black shadow-[0_1px_4px_rgba(0,0,0,0.08)]"
                : "bg-transparent text-[#666666] hover:text-black"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode("register")}
            className={`h-[34px] rounded-[7px] text-[13px] font-bold transition-colors ${
              mode === "register"
                ? "bg-white text-black shadow-[0_1px_4px_rgba(0,0,0,0.08)]"
                : "bg-transparent text-[#666666] hover:text-black"
            }`}
          >
            Sign Up
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-[14px] rounded-[10px] border border-[#fe5b58]/30 bg-[#fff2f2] px-[12px] py-[9px] text-left text-[12px] font-medium leading-[17px] text-[#d63333]"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-[16px] space-y-[12px] text-left">
          {mode === "register" && (
            <div>
              <label
                htmlFor="weverse-auth-name"
                className="block text-[12px] font-semibold text-[#484848]"
              >
                Nickname
              </label>
              <input
                id="weverse-auth-name"
                name="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your fan nickname (e.g. GLLIT_Vn)"
                className="mt-[5px] h-[42px] w-full rounded-[8px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="weverse-auth-email"
              className="block text-[12px] font-semibold text-[#484848]"
            >
              Email
            </label>
            <input
              id="weverse-auth-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="mt-[5px] h-[42px] w-full rounded-[8px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="weverse-auth-password"
                className="block text-[12px] font-semibold text-[#484848]"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="bg-transparent p-0 text-[11px] font-semibold text-[#00b8c1] hover:underline"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="weverse-auth-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                mode === "register"
                  ? "At least 8 characters"
                  : "Enter your password"
              }
              className="mt-[5px] h-[42px] w-full rounded-[8px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
            />
          </div>

          {mode === "register" && (
            <div>
              <label
                htmlFor="weverse-auth-confirm-password"
                className="block text-[12px] font-semibold text-[#484848]"
              >
                Confirm Password
              </label>
              <input
                id="weverse-auth-confirm-password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="mt-[5px] h-[42px] w-full rounded-[8px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
              />
            </div>
          )}

          {mode === "login" && demoLoginEnabled && (
            <div className="rounded-[12px] border border-black/[0.07] bg-[#f7f9fc] p-[12px]">
              <div className="flex items-center justify-between gap-[8px]">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.03em] text-[#475569]">
                  Gợi ý tài khoản test (Dev)
                </span>
                <span className="text-[10px] font-semibold text-[#7a8499]">
                  Bấm Điền hoặc Vào luôn
                </span>
              </div>
              <div className="mt-[8px] max-h-[190px] space-y-[6px] overflow-y-auto pr-[2px]">
                {DEV_TEST_ACCOUNTS.map((acct) => {
                  const badgeStyle =
                    acct.role === "ADMIN"
                      ? "bg-[#121c2e] text-[#00cbd5]"
                      : acct.role === "ARTIST"
                        ? "bg-[#dffafb] text-[#008b94]"
                        : "bg-[#eef2ff] text-[#3b5bdb]";
                  return (
                    <div
                      key={acct.email}
                      className="flex items-center justify-between gap-[8px] rounded-[9px] border border-black/[0.06] bg-white px-[10px] py-[7px]"
                    >
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => fillQuickAccount(acct.email)}
                        className="min-w-0 flex-1 bg-transparent p-0 text-left"
                      >
                        <div className="flex items-center gap-[6px]">
                          <span
                            className={`rounded px-[6px] py-[1px] text-[10px] font-extrabold ${badgeStyle}`}
                          >
                            {acct.role}
                          </span>
                          <strong className="truncate text-[12px] font-bold text-[#111b2e]">
                            {acct.label}
                          </strong>
                        </div>
                        <div className="mt-[2px] truncate text-[11px] text-[#64748b]">
                          {acct.subtitle} · {acct.email}
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-[4px]">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => fillQuickAccount(acct.email)}
                          className="rounded-[6px] border border-black/10 bg-[#f8fafc] px-[7px] py-[4px] text-[10px] font-bold text-[#334155] hover:bg-[#e2e8f0] disabled:opacity-50"
                        >
                          Điền
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void quickLoginAs(acct)}
                          className="rounded-[6px] bg-[#00cbd5] px-[8px] py-[4px] text-[10px] font-extrabold text-white hover:bg-[#00b8c1] disabled:opacity-50"
                        >
                          Vào luôn
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-[4px] flex flex-col gap-[8px]">
            <button
              type="submit"
              disabled={submitting}
              className="flex h-[44px] w-full items-center justify-center rounded-[8px] bg-[#00cbd5] text-[14px] font-bold text-white transition-colors hover:bg-[#00b8c1] disabled:opacity-60"
            >
              {submitting
                ? mode === "login"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "login"
                  ? "Sign In to IllitOne"
                  : "Create Account"}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-[40px] w-full rounded-[8px] border border-[#ebedf2] bg-white text-[14px] font-medium text-[#484848] hover:bg-[#f7f8fa]"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
