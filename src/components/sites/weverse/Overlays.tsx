"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authApi, type AuthResponse } from "@/lib/api";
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

export interface CookiePreferences {
  analytics: boolean;
  functional: boolean;
  advertising: boolean;
}

interface CookieCustomizeModalProps {
  open: boolean;
  preferences?: CookiePreferences;
  onClose: () => void;
  onSave: (preferences: CookiePreferences) => void;
}

export function CookieCustomizeModal({
  open,
  preferences,
  onClose,
  onSave,
}: CookieCustomizeModalProps) {
  const [expandedKey, setExpandedKey] = useState<string | null>("essential");
  const [consents, setConsents] = useState<CookiePreferences>(
    preferences ?? {
      analytics: true,
      functional: true,
      advertising: false,
    }
  );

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
    const next: CookiePreferences = {
      analytics: false,
      functional: false,
      advertising: false,
    };
    setConsents(next);
    onSave(next);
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
            const checked =
              category.required ||
              Boolean(
                consents[category.key as keyof CookiePreferences]
              );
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
                        onChange={() => {
                          const key = category.key as keyof CookiePreferences;
                          setConsents((prev) => ({
                            ...prev,
                            [key]: !prev[key],
                          }));
                        }}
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
            onClick={() => onSave(consents)}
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
  onAuthLogin?: (input: {
    email: string;
    password: string;
  }) => Promise<AuthResponse>;
  onAuthVerifyLoginOtp?: (input: {
    challengeToken: string;
    otpCode: string;
  }) => Promise<void>;
  onAuthRegister?: (input: {
    name: string;
    email: string;
    password: string;
    otpCode: string;
  }) => Promise<void>;
}

type AuthModalView = "login" | "login-2fa" | "register" | "forgot";

export function LoginPromptModal({
  open,
  onClose,
  onConfirmLogin,
  onAuthLogin,
  onAuthVerifyLoginOtp,
  onAuthRegister,
}: LoginPromptModalProps) {
  const [mode, setMode] = useState<AuthModalView>("login");
  const [registerStep, setRegisterStep] = useState<"details" | "otp">("details");
  const [forgotStep, setForgotStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [maskedEmail, setMaskedEmail] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open || resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, resendCooldown]);

  if (!open) return null;

  const demoLoginEnabled = isDevQuickLoginEnabled();

  const handleCloseModal = () => {
    if (submitting || resendingOtp) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setOtpCode("");
    setChallengeToken(null);
    setResendCooldown(0);
    setRegisterStep("details");
    setForgotStep("email");
    if (mode === "login-2fa") {
      setMode("login");
    }
    onClose();
  };

  const switchMode = (nextMode: "login" | "register" | "forgot") => {
    setMode(nextMode);
    setRegisterStep("details");
    setForgotStep("email");
    setOtpCode("");
    setChallengeToken(null);
    setMaskedEmail("");
    setResendCooldown(0);
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const fillQuickAccount = (presetEmail: string) => {
    if (!demoLoginEnabled) return;
    const demoPass = getDevQuickLoginPassword();
    switchMode("login");
    setEmail(presetEmail);
    setPassword(demoPass);
  };

  const quickLoginAs = async (preset: DevTestAccountPreset) => {
    if (!demoLoginEnabled) return;
    const demoPass = getDevQuickLoginPassword();
    switchMode("login");
    setEmail(preset.email);
    setPassword(demoPass);

    if (onAuthLogin) {
      setSubmitting(true);
      try {
        const res = await onAuthLogin({
          email: preset.email,
          password: demoPass,
        });
        setPassword("");
        if (res?.requiresTwoFactor && res.challengeToken) {
          setChallengeToken(res.challengeToken);
          setMaskedEmail(res.maskedEmail || preset.email);
          setResendCooldown(res.resendAfterSeconds ?? 60);
          setOtpCode("");
          setMode("login-2fa");
          setInfoMessage(
            `Enter the 6-digit code sent to ${res.maskedEmail || preset.email}.`
          );
        }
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

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resendingOtp) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setResendingOtp(true);
    try {
      if (mode === "register") {
        const challenge = await authApi.sendRegisterOtp(email.trim());
        setMaskedEmail(challenge.maskedEmail || email.trim());
        setResendCooldown(challenge.resendAfterSeconds || 60);
        setInfoMessage(
          `A new 6-digit code was sent to ${challenge.maskedEmail || email.trim()}.`
        );
      } else if (mode === "forgot") {
        const challenge = await authApi.forgotPassword(email.trim());
        setMaskedEmail(challenge.maskedEmail || email.trim());
        setResendCooldown(challenge.resendAfterSeconds || 60);
        setInfoMessage(
          `If ${challenge.maskedEmail || email.trim()} is registered, a new code was sent.`
        );
      } else if (mode === "login-2fa" && challengeToken) {
        const challenge = await authApi.resendLoginOtp(challengeToken);
        if (challenge.challengeToken) {
          setChallengeToken(challenge.challengeToken);
        }
        setMaskedEmail(challenge.maskedEmail || maskedEmail);
        setResendCooldown(challenge.resendAfterSeconds || 60);
        setInfoMessage(
          `A new 6-digit login code was sent to ${challenge.maskedEmail || maskedEmail}.`
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to resend OTP code."
      );
    } finally {
      setResendingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (mode === "login-2fa") {
      if (!challengeToken) {
        setErrorMessage("Verification session expired. Please sign in again.");
        setMode("login");
        return;
      }
      if (!/^\d{6}$/.test(otpCode.trim())) {
        setErrorMessage("Please enter the 6-digit verification code.");
        return;
      }
      if (!onAuthVerifyLoginOtp) {
        setErrorMessage("Two-factor verification handler is unavailable.");
        return;
      }
      setSubmitting(true);
      try {
        await onAuthVerifyLoginOtp({
          challengeToken,
          otpCode: otpCode.trim(),
        });
        setPassword("");
        setOtpCode("");
        setChallengeToken(null);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Verification failed. Please check the code and try again."
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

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

      if (registerStep === "details") {
        setSubmitting(true);
        try {
          const challenge = await authApi.sendRegisterOtp(trimmedEmail);
          setMaskedEmail(challenge.maskedEmail || trimmedEmail);
          setResendCooldown(challenge.resendAfterSeconds || 60);
          setOtpCode("");
          setRegisterStep("otp");
          setInfoMessage(
            `We sent a 6-digit verification code to ${challenge.maskedEmail || trimmedEmail}.`
          );
        } catch (err) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Could not send verification code. Please try again."
          );
        } finally {
          setSubmitting(false);
        }
        return;
      }

      if (!/^\d{6}$/.test(otpCode.trim())) {
        setErrorMessage("Please enter the 6-digit OTP sent to your email.");
        return;
      }

      if (onAuthRegister) {
        setSubmitting(true);
        try {
          await onAuthRegister({
            name: trimmedName,
            email: trimmedEmail,
            password,
            otpCode: otpCode.trim(),
          });
          setPassword("");
          setConfirmPassword("");
          setOtpCode("");
          setRegisterStep("details");
        } catch (err) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Registration failed. Please check your OTP code and try again."
          );
        } finally {
          setSubmitting(false);
        }
        return;
      }

      onConfirmLogin(trimmedName);
      return;
    }

    if (mode === "forgot") {
      if (forgotStep === "email") {
        setSubmitting(true);
        try {
          const challenge = await authApi.forgotPassword(trimmedEmail);
          setMaskedEmail(challenge.maskedEmail || trimmedEmail);
          setResendCooldown(challenge.resendAfterSeconds || 60);
          setOtpCode("");
          setPassword("");
          setConfirmPassword("");
          setForgotStep("reset");
          setInfoMessage(
            `If ${challenge.maskedEmail || trimmedEmail} is registered, a 6-digit reset code was sent.`
          );
        } catch (err) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Could not start password reset. Please try again."
          );
        } finally {
          setSubmitting(false);
        }
        return;
      }

      if (!/^\d{6}$/.test(otpCode.trim())) {
        setErrorMessage("Please enter the 6-digit verification code.");
        return;
      }
      if (password.length < 8) {
        setErrorMessage("New password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match.");
        return;
      }

      setSubmitting(true);
      try {
        await authApi.resetPassword({
          email: trimmedEmail,
          otpCode: otpCode.trim(),
          newPassword: password,
        });
        setMode("login");
        setForgotStep("email");
        setPassword("");
        setConfirmPassword("");
        setOtpCode("");
        setResendCooldown(0);
        setInfoMessage(
          "Password updated successfully. Please sign in with your new password."
        );
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Password reset failed. Please verify your OTP code."
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    if (onAuthLogin) {
      setSubmitting(true);
      try {
        const res = await onAuthLogin({
          email: trimmedEmail,
          password,
        });
        setPassword("");
        if (res?.requiresTwoFactor && res.challengeToken) {
          setChallengeToken(res.challengeToken);
          setMaskedEmail(res.maskedEmail || trimmedEmail);
          setResendCooldown(res.resendAfterSeconds ?? 60);
          setOtpCode("");
          setMode("login-2fa");
          setInfoMessage(
            `Enter the 6-digit verification code sent to ${res.maskedEmail || trimmedEmail}.`
          );
        }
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

  const titleText =
    mode === "login"
      ? "IllitOne Account Sign In"
      : mode === "login-2fa"
        ? "Two-Factor Verification"
        : mode === "forgot"
          ? "Reset Your Password"
          : registerStep === "otp"
            ? "Verify Your Email"
            : "Create Your IllitOne Account";

  const subtitleText =
    mode === "login"
      ? "Sign in with your IllitOne account to join communities, publish posts, comment, and send fan letters."
      : mode === "login-2fa"
        ? "Enter the 6-digit verification code sent to your email to finish signing in."
        : mode === "forgot"
          ? forgotStep === "email"
            ? "Enter your account email and we will send you a 6-digit verification code."
            : "Enter the 6-digit code from your email and choose a new password."
          : registerStep === "otp"
            ? "Enter the 6-digit code sent to your email address to activate your account."
            : "Register a new account to join artist communities and interact with idols.";

  const submitLabel = submitting
    ? mode === "login"
      ? "Signing in..."
      : mode === "login-2fa"
        ? "Verifying..."
        : mode === "forgot"
          ? forgotStep === "email"
            ? "Sending code..."
            : "Resetting password..."
          : registerStep === "details"
            ? "Sending verification code..."
            : "Verifying & creating account..."
    : mode === "login"
      ? "Sign In to IllitOne"
      : mode === "login-2fa"
        ? "Verify & Sign In"
        : mode === "forgot"
          ? forgotStep === "email"
            ? "Send Reset Code"
            : "Reset Password"
          : registerStep === "details"
            ? "Send Verification Code"
            : "Verify & Create Account";

  const showTopTabs = mode === "login" || mode === "register";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Log in to IllitOne"
      className="fixed inset-0 z-[160] flex items-center justify-center bg-black/50 px-[16px] py-[20px]"
      onClick={handleCloseModal}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-[430px] overflow-y-auto rounded-[18px] bg-white p-[28px] text-center shadow-[0_16px_48px_rgba(0,0,0,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleCloseModal}
          disabled={submitting || resendingOtp}
          aria-label="Close login dialog"
          className="absolute right-[14px] top-[14px] flex h-[32px] w-[32px] items-center justify-center rounded-full text-[#666666] hover:bg-black/[0.04]"
        >
          <CloseIcon className="h-[18px] w-[18px]" />
        </button>

        <div className="mx-auto mb-[14px] flex justify-center text-black">
          <WeverseWordmarkIcon className="h-[22px] w-[104px]" />
        </div>
        <h2 className="m-0 text-[18px] font-bold leading-[24px] text-black">
          {titleText}
        </h2>
        <p className="mb-0 mt-[6px] text-[13px] leading-[19px] text-[#666666]">
          {subtitleText}
        </p>

        {/* Login / Register Mode Switcher */}
        {showTopTabs && (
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
        )}

        {infoMessage && (
          <div
            role="status"
            className="mt-[14px] rounded-[10px] border border-[#00cbd5]/35 bg-[#edfcfd] px-[12px] py-[9px] text-left text-[12px] font-medium leading-[17px] text-[#0b6e75]"
          >
            {infoMessage}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-[14px] rounded-[10px] border border-[#fe5b58]/30 bg-[#fff2f2] px-[12px] py-[9px] text-left text-[12px] font-medium leading-[17px] text-[#d63333]"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-[16px] space-y-[12px] text-left">
          {mode === "register" && registerStep === "details" && (
            <>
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
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-[5px] h-[42px] w-full rounded-[8px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                />
              </div>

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
            </>
          )}

          {mode === "register" && registerStep === "otp" && (
            <>
              <div className="rounded-[10px] border border-black/[0.06] bg-[#f8fafc] px-[12px] py-[10px] text-[12px] text-[#475569]">
                Verifying email:{" "}
                <strong className="text-[#0f172a]">
                  {maskedEmail || email.trim()}
                </strong>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="weverse-auth-register-otp"
                    className="block text-[12px] font-semibold text-[#484848]"
                  >
                    6-Digit Verification Code
                  </label>
                  <button
                    type="button"
                    disabled={resendCooldown > 0 || resendingOtp}
                    onClick={() => void handleResendOtp()}
                    className="bg-transparent p-0 text-[11px] font-semibold text-[#00b8c1] hover:underline disabled:text-[#94a3b8] disabled:no-underline"
                  >
                    {resendingOtp
                      ? "Sending..."
                      : resendCooldown > 0
                        ? `Resend in ${resendCooldown}s`
                        : "Resend code"}
                  </button>
                </div>
                <input
                  id="weverse-auth-register-otp"
                  name="otpCode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  className="mt-[5px] h-[46px] w-full rounded-[8px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-center font-mono text-[20px] font-bold tracking-[0.35em] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                />
              </div>
            </>
          )}

          {mode === "login-2fa" && (
            <>
              <div className="rounded-[10px] border border-black/[0.06] bg-[#f8fafc] px-[12px] py-[10px] text-[12px] text-[#475569]">
                Code sent to{" "}
                <strong className="text-[#0f172a]">
                  {maskedEmail || email.trim()}
                </strong>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="weverse-auth-2fa-otp"
                    className="block text-[12px] font-semibold text-[#484848]"
                  >
                    6-Digit Verification Code
                  </label>
                  <button
                    type="button"
                    disabled={resendCooldown > 0 || resendingOtp}
                    onClick={() => void handleResendOtp()}
                    className="bg-transparent p-0 text-[11px] font-semibold text-[#00b8c1] hover:underline disabled:text-[#94a3b8] disabled:no-underline"
                  >
                    {resendingOtp
                      ? "Sending..."
                      : resendCooldown > 0
                        ? `Resend in ${resendCooldown}s`
                        : "Resend code"}
                  </button>
                </div>
                <input
                  id="weverse-auth-2fa-otp"
                  name="otpCode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  className="mt-[5px] h-[46px] w-full rounded-[8px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-center font-mono text-[20px] font-bold tracking-[0.35em] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                />
              </div>
            </>
          )}

          {mode === "forgot" && (
            <>
              <div>
                <label
                  htmlFor="weverse-auth-forgot-email"
                  className="block text-[12px] font-semibold text-[#484848]"
                >
                  Account Email
                </label>
                <input
                  id="weverse-auth-forgot-email"
                  name="email"
                  type="email"
                  required
                  readOnly={forgotStep === "reset"}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className={`mt-[5px] h-[42px] w-full rounded-[8px] border border-[#dcdee4] px-[12px] text-[14px] outline-none ${
                    forgotStep === "reset"
                      ? "bg-[#eef1f6] text-[#555555]"
                      : "bg-[#f7f8fa] text-black focus:border-[#00cbd5] focus:bg-white"
                  }`}
                />
              </div>

              {forgotStep === "reset" && (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="weverse-auth-forgot-otp"
                        className="block text-[12px] font-semibold text-[#484848]"
                      >
                        6-Digit Reset Code
                      </label>
                      <button
                        type="button"
                        disabled={resendCooldown > 0 || resendingOtp}
                        onClick={() => void handleResendOtp()}
                        className="bg-transparent p-0 text-[11px] font-semibold text-[#00b8c1] hover:underline disabled:text-[#94a3b8] disabled:no-underline"
                      >
                        {resendingOtp
                          ? "Sending..."
                          : resendCooldown > 0
                            ? `Resend in ${resendCooldown}s`
                            : "Resend code"}
                      </button>
                    </div>
                    <input
                      id="weverse-auth-forgot-otp"
                      name="otpCode"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) =>
                        setOtpCode(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                      placeholder="000000"
                      className="mt-[5px] h-[46px] w-full rounded-[8px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-center font-mono text-[20px] font-bold tracking-[0.35em] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="weverse-auth-new-password"
                        className="block text-[12px] font-semibold text-[#484848]"
                      >
                        New Password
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
                      id="weverse-auth-new-password"
                      name="newPassword"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="mt-[5px] h-[42px] w-full rounded-[8px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="weverse-auth-confirm-new-password"
                      className="block text-[12px] font-semibold text-[#484848]"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="weverse-auth-confirm-new-password"
                      name="confirmNewPassword"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="mt-[5px] h-[42px] w-full rounded-[8px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                    />
                  </div>
                </>
              )}
            </>
          )}

          {mode === "login" && (
            <>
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
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-[5px] h-[42px] w-full rounded-[8px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                />
                <div className="mt-[6px] flex justify-end">
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="bg-transparent p-0 text-[11px] font-semibold text-[#00b8c1] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              </div>
            </>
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
              {submitLabel}
            </button>

            {mode === "register" && registerStep === "otp" && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setRegisterStep("details");
                  setOtpCode("");
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                className="h-[40px] w-full rounded-[8px] border border-[#ebedf2] bg-white text-[14px] font-medium text-[#484848] hover:bg-[#f7f8fa]"
              >
                Edit Details
              </button>
            )}

            {(mode === "login-2fa" || mode === "forgot") && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => switchMode("login")}
                className="h-[40px] w-full rounded-[8px] border border-[#ebedf2] bg-white text-[14px] font-medium text-[#484848] hover:bg-[#f7f8fa]"
              >
                Back to Sign In
              </button>
            )}

            <button
              type="button"
              onClick={handleCloseModal}
              disabled={submitting || resendingOtp}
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
