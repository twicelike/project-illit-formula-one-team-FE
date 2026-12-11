"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  authApi,
  fandomApi,
  getStoredTokens,
  notificationApi,
  postApi,
  resolveSlugForFandomName,
  type MyCommunityDto,
  type NotificationSettingsDto,
  type UserProfileDto,
} from "@/lib/api";
import { COOKIE_CATEGORIES } from "./data";
import {
  DmMessageIcon,
  MenuIcon,
  UserGuestIcon,
  VerifiedBadgeIcon,
  WeverseWordmarkIcon,
} from "./icons";
import { NotificationBellButton } from "./NotificationBellButton";
import type { CookiePreferences } from "./Overlays";
import { SearchCommunitiesDrawer } from "./SearchCommunitiesDrawer";
import { useWeverseApp } from "./WeverseAppProvider";
import { WeverseFooter } from "./WeverseFooter";
import { WeverseGlobalMenuDrawer } from "./WeverseGlobalMenuDrawer";

type SettingsTab =
  | "account"
  | "security"
  | "notifications"
  | "communities"
  | "privacy";

const SETTINGS_TABS: Array<{
  key: SettingsTab;
  label: string;
  description: string;
}> = [
  {
    key: "account",
    label: "Account & Profile",
    description: "Display name, avatar, email & account status",
  },
  {
    key: "security",
    label: "Security & Login",
    description: "Password, 2FA Email OTP & active sessions",
  },
  {
    key: "notifications",
    label: "Notifications",
    description: "Choose which alerts you receive",
  },
  {
    key: "communities",
    label: "Communities",
    description: "Manage joined fandoms & nicknames",
  },
  {
    key: "privacy",
    label: "Privacy & Cookies",
    description: "Cookie consent & legal policies",
  },
];

function normalizeTab(raw: string | null): SettingsTab {
  if (
    raw === "account" ||
    raw === "security" ||
    raw === "notifications" ||
    raw === "communities" ||
    raw === "privacy"
  ) {
    return raw;
  }
  return "account";
}

function formatJoinedDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function SettingsToggle({
  checked,
  disabled,
  label,
  description,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  description: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-[16px] rounded-[12px] border border-black/[0.06] bg-[#fafbfd] px-[14px] py-[12px]">
      <div className="min-w-0">
        <div className="text-[14px] font-bold text-[#111827]">{label}</div>
        <p className="mb-0 mt-[2px] text-[12px] leading-[17px] text-[#64748b]">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-[24px] w-[44px] shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
          checked ? "bg-[#00cbd5]" : "bg-[#cbd5e1]"
        }`}
      >
        <span
          className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[22px]" : "translate-x-[3px]"
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = normalizeTab(searchParams.get("tab"));

  const {
    user,
    authHydrated,
    allArtistsCatalog,
    toggleJoinCommunity,
    openJoinNicknameModal,
    refreshCommunitiesFromBackend,
    logoutDemo,
    openLoginModal,
    openCookieModal,
    cookiePreferences,
    updateCookiePreferences,
    dmMode,
    setDmMode,
    showToast,
  } = useWeverseApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchDrawerOpen, setSearchDrawerOpen] = useState(false);

  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // Personal Profile
  const [editName, setEditName] = useState("");
  const [editAvatar, setEditAvatar] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  // Artist Profile
  const [artistStageName, setArtistStageName] = useState("");
  const [artistBio, setArtistBio] = useState("");
  const [artistAvatar, setArtistAvatar] = useState("");
  const [savingArtistProfile, setSavingArtistProfile] = useState(false);

  // Change Email (OTP)
  const [emailChangeOpen, setEmailChangeOpen] = useState(false);
  const [emailChangeStep, setEmailChangeStep] = useState<"form" | "otp">("form");
  const [newEmailInput, setNewEmailInput] = useState("");
  const [emailChangePassword, setEmailChangePassword] = useState("");
  const [emailChangeOtp, setEmailChangeOtp] = useState("");
  const [emailChangeMasked, setEmailChangeMasked] = useState("");
  const [emailChangeCooldown, setEmailChangeCooldown] = useState(0);
  const [sendingEmailOtp, setSendingEmailOtp] = useState(false);
  const [confirmingEmail, setConfirmingEmail] = useState(false);

  // Deactivate Account (OTP)
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivateStep, setDeactivateStep] = useState<"confirm" | "otp">("confirm");
  const [deactivatePassword, setDeactivatePassword] = useState("");
  const [deactivateOtp, setDeactivateOtp] = useState("");
  const [deactivateMasked, setDeactivateMasked] = useState("");
  const [deactivateCooldown, setDeactivateCooldown] = useState(0);
  const [sendingDeactivateOtp, setSendingDeactivateOtp] = useState(false);
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);

  // Change Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // Two-Factor Authentication (Email OTP)
  const [twoFaTargetEnable, setTwoFaTargetEnable] = useState<boolean | null>(
    null
  );
  const [twoFaPassword, setTwoFaPassword] = useState("");
  const [twoFaOtpCode, setTwoFaOtpCode] = useState("");
  const [twoFaMaskedEmail, setTwoFaMaskedEmail] = useState("");
  const [twoFaResendCooldown, setTwoFaResendCooldown] = useState(0);
  const [twoFaSending, setTwoFaSending] = useState(false);
  const [twoFaConfirming, setTwoFaConfirming] = useState(false);

  // Active Sessions
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  // Notifications
  const [notifSettings, setNotifSettings] = useState<NotificationSettingsDto>({
    notifySocial: true,
    notifyArtistUpdates: true,
    notifyDm: true,
    notifyShopOrders: true,
    notifyEvents: true,
  });
  const [loadingNotifSettings, setLoadingNotifSettings] = useState(false);
  const [savingNotifSettings, setSavingNotifSettings] = useState(false);

  // Communities
  const [myCommunities, setMyCommunities] = useState<MyCommunityDto[]>([]);
  const [loadingCommunities, setLoadingCommunities] = useState(false);

  const selectTab = (tab: SettingsTab) => {
    router.replace(`/settings?tab=${tab}`, { scroll: false });
  };

  const loadSettingsData = useCallback(async () => {
    if (!authHydrated) return;
    const tokens = getStoredTokens();
    if (!tokens?.accessToken) {
      setProfile(null);
      setLoadingProfile(false);
      return;
    }

    setLoadingProfile(true);
    setLoadingNotifSettings(true);
    setLoadingCommunities(true);

    try {
      const [me, notifRes, commRes] = await Promise.all([
        authApi.getMyProfile(),
        notificationApi.getSettings().catch(() => null),
        fandomApi.getMyCommunities({ size: 50 }).catch(() => null),
      ]);

      setProfile(me);
      setEditName(me.name || "");
      setEditAvatar(me.avatar || "");
      if (me.artistProfile) {
        setArtistStageName(me.artistProfile.stageName || me.name || "");
        setArtistBio(me.artistProfile.bio || "");
        setArtistAvatar(me.artistProfile.avatar || me.avatar || "");
      }
      if (notifRes) {
        setNotifSettings(notifRes);
      }
      if (commRes) {
        setMyCommunities(commRes.content ?? []);
      }
    } catch {
      setProfile(null);
    } finally {
      setLoadingProfile(false);
      setLoadingNotifSettings(false);
      setLoadingCommunities(false);
    }
  }, [authHydrated]);

  useEffect(() => {
    void loadSettingsData();
  }, [loadSettingsData, user?.id]);

  // Cooldown timers
  useEffect(() => {
    if (twoFaResendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setTwoFaResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [twoFaResendCooldown]);

  useEffect(() => {
    if (emailChangeCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setEmailChangeCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [emailChangeCooldown]);

  useEffect(() => {
    if (deactivateCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setDeactivateCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [deactivateCooldown]);

  const displayName =
    profile?.artistProfile?.stageName ||
    profile?.name ||
    user?.nickname ||
    "IllitOne Member";
  const displayEmail = profile?.email || user?.email || "";
  const displayAvatar =
    profile?.artistProfile?.avatar || profile?.avatar || user?.avatar || null;
  const displayRole = (profile?.role || user?.role || "FAN").toUpperCase();
  const isArtistRole = displayRole === "ARTIST";
  const isAdminRole = displayRole === "ADMIN";
  const displayTier =
    profile?.memberProfile?.membershipTier || user?.membershipTier || "STANDARD";

  const handleAvatarUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const uploaded = await postApi.uploadMedia(file, "avatars");
      setEditAvatar(uploaded.mediaUrl);
      const updated = await authApi.updateMyProfile({
        name: editName.trim() || displayName,
        avatar: uploaded.mediaUrl,
      });
      setProfile(updated);
      await refreshCommunitiesFromBackend();
      showToast("Avatar updated!");
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Avatar upload failed. You can also paste an image URL."
      );
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleSavePersonalProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = editName.trim();
    if (trimmedName.length < 2) {
      showToast("Nickname must be at least 2 characters.");
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await authApi.updateMyProfile({
        name: trimmedName,
        avatar: editAvatar.trim() || null,
      });
      setProfile(updated);
      await refreshCommunitiesFromBackend();
      showToast("Personal profile updated!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update profile"
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveArtistProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artistStageName.trim()) {
      showToast("Stage name is required.");
      return;
    }
    setSavingArtistProfile(true);
    try {
      const updatedArtist = await authApi.updateMyArtistProfile({
        stageName: artistStageName.trim(),
        bio: artistBio.trim() || null,
        avatar: artistAvatar.trim() || null,
      });
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              artistProfile: updatedArtist,
            }
          : prev
      );
      await refreshCommunitiesFromBackend();
      showToast("Artist profile updated!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update artist profile"
      );
    } finally {
      setSavingArtistProfile(false);
    }
  };

  const handleSendChangeEmailOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const nextEmail = newEmailInput.trim();
    if (!nextEmail || !nextEmail.includes("@")) {
      showToast("Please enter a valid new email address.");
      return;
    }
    if (!emailChangePassword) {
      showToast("Please enter your current password.");
      return;
    }
    setSendingEmailOtp(true);
    try {
      const challenge = await authApi.sendChangeEmailOtp({
        newEmail: nextEmail,
        currentPassword: emailChangePassword,
      });
      setEmailChangeMasked(challenge.maskedEmail || nextEmail);
      setEmailChangeCooldown(challenge.resendAfterSeconds || 60);
      setEmailChangeOtp("");
      setEmailChangeStep("otp");
      showToast(
        `Verification code sent to ${challenge.maskedEmail || nextEmail}.`
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Could not send email verification code"
      );
    } finally {
      setSendingEmailOtp(false);
    }
  };

  const handleConfirmChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(emailChangeOtp.trim())) {
      showToast("Please enter the 6-digit verification code.");
      return;
    }
    setConfirmingEmail(true);
    try {
      await authApi.confirmChangeEmail({
        newEmail: newEmailInput.trim(),
        otpCode: emailChangeOtp.trim(),
        currentPassword: emailChangePassword,
      });
      const updatedProfile = await authApi.getMyProfile();
      setProfile(updatedProfile);
      await refreshCommunitiesFromBackend();
      setEmailChangeOpen(false);
      setEmailChangeStep("form");
      setNewEmailInput("");
      setEmailChangePassword("");
      setEmailChangeOtp("");
      setEmailChangeCooldown(0);
      showToast("Account email updated successfully!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update account email"
      );
    } finally {
      setConfirmingEmail(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast("Please enter your current password.");
      return;
    }
    if (newPassword.length < 8) {
      showToast("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showToast("New passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      await authApi.changeMyPassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      showToast("Password updated successfully!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update password"
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRequestTwoFactorOtp = async (enable: boolean) => {
    if (twoFaSending || twoFaConfirming) return;
    setTwoFaSending(true);
    try {
      const challenge = await authApi.sendTwoFactorOtp(enable);
      setTwoFaTargetEnable(enable);
      setTwoFaMaskedEmail(challenge.maskedEmail || displayEmail);
      setTwoFaResendCooldown(challenge.resendAfterSeconds || 60);
      setTwoFaOtpCode("");
      showToast(
        `Verification code sent to ${challenge.maskedEmail || displayEmail}.`
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Failed to send two-factor verification code"
      );
    } finally {
      setTwoFaSending(false);
    }
  };

  const handleConfirmTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (twoFaTargetEnable === null) return;
    if (!twoFaPassword) {
      showToast("Please enter your current password.");
      return;
    }
    if (!/^\d{6}$/.test(twoFaOtpCode.trim())) {
      showToast("Please enter the 6-digit verification code.");
      return;
    }
    setTwoFaConfirming(true);
    try {
      const status = await authApi.confirmTwoFactor({
        enable: twoFaTargetEnable,
        otpCode: twoFaOtpCode.trim(),
        currentPassword: twoFaPassword,
      });
      setProfile((prev) =>
        prev ? { ...prev, twoFactorEnabled: status.twoFactorEnabled } : prev
      );
      setTwoFaTargetEnable(null);
      setTwoFaPassword("");
      setTwoFaOtpCode("");
      setTwoFaResendCooldown(0);
      showToast(
        status.twoFactorEnabled
          ? "Two-factor authentication enabled!"
          : "Two-factor authentication disabled."
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Failed to update two-factor authentication"
      );
    } finally {
      setTwoFaConfirming(false);
    }
  };

  const handleLogoutAllDevices = async () => {
    setLoggingOutAll(true);
    try {
      await authApi.logoutAllDevices();
      logoutDemo();
      showToast("Signed out of all devices.");
      router.push("/");
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Could not revoke active sessions"
      );
    } finally {
      setLoggingOutAll(false);
      setConfirmLogoutAll(false);
    }
  };

  const handleSaveNotifSettings = async () => {
    setSavingNotifSettings(true);
    try {
      const updated = await notificationApi.updateSettings(notifSettings);
      setNotifSettings(updated);
      showToast("Notification preferences saved!");
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Failed to save notification preferences"
      );
    } finally {
      setSavingNotifSettings(false);
    }
  };

  const handleSendDeactivateOtp = async () => {
    if (sendingDeactivateOtp) return;
    setSendingDeactivateOtp(true);
    try {
      const challenge = await authApi.sendDeactivateAccountOtp();
      setDeactivateMasked(challenge.maskedEmail || displayEmail);
      setDeactivateCooldown(challenge.resendAfterSeconds || 60);
      setDeactivateOtp("");
      setDeactivateStep("otp");
      showToast(
        `Deactivation code sent to ${challenge.maskedEmail || displayEmail}.`
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Failed to send deactivation verification code"
      );
    } finally {
      setSendingDeactivateOtp(false);
    }
  };

  const handleConfirmDeactivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deactivatePassword) {
      showToast("Please enter your current password.");
      return;
    }
    if (!/^\d{6}$/.test(deactivateOtp.trim())) {
      showToast("Please enter the 6-digit verification code.");
      return;
    }
    setConfirmingDeactivate(true);
    try {
      await authApi.deactivateAccount({
        currentPassword: deactivatePassword,
        otpCode: deactivateOtp.trim(),
      });
      logoutDemo();
      showToast("Your account has been deactivated.");
      router.push("/");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not deactivate account"
      );
    } finally {
      setConfirmingDeactivate(false);
    }
  };

  const handleLeaveCommunity = async (fandomName: string) => {
    const slug = resolveSlugForFandomName(fandomName);
    await toggleJoinCommunity(slug);
    const res = await fandomApi.getMyCommunities({ size: 50 }).catch(() => null);
    if (res) {
      setMyCommunities(res.content ?? []);
    }
  };

  const handleUpdateCookieToggle = (key: keyof CookiePreferences, val: boolean) => {
    updateCookiePreferences({
      ...cookiePreferences,
      [key]: val,
    });
    showToast("Cookie preferences updated.");
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-black">
      {/* Top Global Bar */}
      <header className="fixed left-0 top-0 z-[100] flex h-[56px] w-full items-center justify-between border-b border-black/[0.06] bg-white px-[20px] max-[673px]:px-[14px]">
        <div className="flex items-center gap-[12px]">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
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
          <span className="rounded-full bg-[#dffafb] px-[12px] py-[4px] text-[11px] font-extrabold text-[#009ba3] max-[600px]:hidden">
            ACCOUNT SETTINGS
          </span>
        </div>

        <div className="flex items-center gap-[10px]">
          <Link
            href="/profile"
            className="rounded-full bg-[#f2f4f8] px-[14px] py-[7px] text-[12px] font-bold text-[#333333] no-underline hover:bg-[#e5e8ef]"
          >
            ← Back to Profile
          </Link>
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
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onOpenSearch={() => setSearchDrawerOpen(true)}
      />
      <SearchCommunitiesDrawer
        open={searchDrawerOpen}
        onClose={() => setSearchDrawerOpen(false)}
      />

      <main className="mx-auto max-w-[1080px] px-[20px] pb-[48px] pt-[78px] max-[673px]:px-[14px]">
        <div className="mb-[18px] flex flex-wrap items-end justify-between gap-[12px]">
          <div>
            <h1 className="m-0 text-[24px] font-extrabold tracking-[-0.02em] text-black">
              Settings
            </h1>
            <p className="mb-0 mt-[4px] text-[13px] text-[#666666]">
              Manage your IllitOne profile, security, notifications, communities, and privacy preferences.
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={logoutDemo}
              className="h-[36px] rounded-full border border-black/15 bg-white px-[14px] text-[12px] font-bold text-[#484848] hover:bg-[#f2f4f8]"
            >
              Sign Out
            </button>
          )}
        </div>

        {!user && !loadingProfile ? (
          <div className="rounded-[20px] border border-black/[0.06] bg-white p-[40px] text-center shadow-sm">
            <UserGuestIcon className="mx-auto h-[48px] w-[48px] text-[#00cbd5]" />
            <h2 className="m-0 mt-[14px] text-[20px] font-extrabold text-black">
              Sign in to manage your Settings
            </h2>
            <p className="mx-auto mb-0 mt-[8px] max-w-[440px] text-[14px] text-[#666666]">
              Log in with your IllitOne account to edit your profile, configure 2FA Email OTP, and customize notification preferences.
            </p>
            <button
              type="button"
              onClick={() => openLoginModal()}
              className="mt-[20px] h-[44px] rounded-full bg-[#00cbd5] px-[28px] text-[14px] font-bold text-white hover:bg-[#00b8c1]"
            >
              Sign In / Sign Up
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-[240px_minmax(0,1fr)] items-start gap-[22px] max-[860px]:grid-cols-1">
            {/* Sidebar Navigation */}
            <aside className="sticky top-[76px] space-y-[12px] max-[860px]:static">
              {user && (
                <div className="rounded-[18px] border border-black/[0.06] bg-white p-[16px] shadow-sm">
                  <div className="flex items-center gap-[10px]">
                    {displayAvatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={displayAvatar}
                        alt={displayName}
                        referrerPolicy="no-referrer"
                        className="h-[42px] w-[42px] shrink-0 rounded-full border border-[#00cbd5] object-cover"
                      />
                    ) : (
                      <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[#00cbd5] text-[16px] font-extrabold text-white">
                        {displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-[4px]">
                        <strong className="truncate text-[14px] font-extrabold text-black">
                          {displayName}
                        </strong>
                        {isArtistRole && (
                          <VerifiedBadgeIcon className="h-[14px] w-[14px] shrink-0" />
                        )}
                      </div>
                      <span className="block truncate text-[11px] text-[#64748b]">
                        {displayEmail}
                      </span>
                    </div>
                  </div>
                  <div className="mt-[10px] flex flex-wrap gap-[6px]">
                    <span className="rounded-full bg-[#f1f5f9] px-[8px] py-[2px] text-[10px] font-extrabold text-[#334155]">
                      {displayRole}
                    </span>
                    <span className="rounded-full bg-[#e0fbfd] px-[8px] py-[2px] text-[10px] font-extrabold text-[#008b94]">
                      {profile?.twoFactorEnabled ? "2FA On" : "2FA Off"}
                    </span>
                  </div>
                </div>
              )}

              <nav
                aria-label="Settings sections"
                className="flex flex-col gap-[4px] rounded-[18px] border border-black/[0.06] bg-white p-[10px] shadow-sm max-[860px]:flex-row max-[860px]:overflow-x-auto"
              >
                {SETTINGS_TABS.map((tab) => {
                  const active = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => selectTab(tab.key)}
                      className={`shrink-0 rounded-[10px] border-l-[3px] px-[12px] py-[10px] text-left transition-colors max-[860px]:border-b-[3px] max-[860px]:border-l-0 ${
                        active
                          ? "border-[#00cbd5] bg-[#edfcfd] text-[#008b94]"
                          : "border-transparent bg-transparent text-[#484848] hover:bg-[#f7f8fa]"
                      }`}
                    >
                      <div className="text-[13px] font-extrabold">
                        {tab.label}
                      </div>
                      <div className="mt-[1px] text-[11px] font-medium text-[#64748b] max-[860px]:hidden">
                        {tab.description}
                      </div>
                    </button>
                  );
                })}
              </nav>
            </aside>

            {/* Active Tab Content */}
            <div className="space-y-[18px]">
              {/* TAB 1: ACCOUNT & PROFILE */}
              {activeTab === "account" && (
                <>
                  {/* Card 1: Personal Profile */}
                  <section className="rounded-[18px] border border-black/[0.06] bg-white p-[24px] shadow-sm">
                    <h2 className="m-0 text-[18px] font-extrabold text-black">
                      Personal Profile
                    </h2>
                    <p className="mb-0 mt-[3px] text-[12px] text-[#666666]">
                      Update your display name, profile avatar, and view your membership tier.
                    </p>

                    <div className="mt-[16px] flex flex-wrap items-center gap-[16px] rounded-[14px] bg-[#f8fafc] p-[14px]">
                      {editAvatar || displayAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={editAvatar || displayAvatar || ""}
                          alt={displayName}
                          referrerPolicy="no-referrer"
                          className="h-[68px] w-[68px] shrink-0 rounded-full border-2 border-[#00cbd5] object-cover"
                        />
                      ) : (
                        <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full bg-[#00cbd5] text-[24px] font-extrabold text-white">
                          {displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-[6px]">
                          <span className="rounded-full bg-[#f3e8ff] px-[9px] py-[2px] text-[11px] font-extrabold text-[#7c3aed]">
                            {displayTier}
                          </span>
                          <span className="rounded-full bg-[#e2e8f0] px-[9px] py-[2px] text-[11px] font-bold text-[#334155]">
                            Joined {formatJoinedDate(profile?.createdAt)}
                          </span>
                        </div>
                        <div className="mt-[8px] flex flex-wrap gap-[8px]">
                          <button
                            type="button"
                            disabled={uploadingAvatar}
                            onClick={() => avatarInputRef.current?.click()}
                            className="h-[34px] rounded-[8px] bg-[#141418] px-[12px] text-[12px] font-bold text-white hover:bg-[#2a2a30] disabled:opacity-60"
                          >
                            {uploadingAvatar ? "Uploading..." : "Upload New Avatar"}
                          </button>
                          <input
                            ref={avatarInputRef}
                            type="file"
                            accept="image/*"
                            onChange={(e) => void handleAvatarUpload(e)}
                            className="hidden"
                          />
                        </div>
                      </div>
                    </div>

                    <form
                      onSubmit={(e) => void handleSavePersonalProfile(e)}
                      className="mt-[16px] space-y-[12px]"
                    >
                      <div>
                        <label
                          htmlFor="settings-display-name"
                          className="block text-[12px] font-bold text-[#484848]"
                        >
                          Nickname / Display Name
                        </label>
                        <input
                          id="settings-display-name"
                          type="text"
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Enter display name"
                          className="mt-[5px] h-[42px] w-full rounded-[10px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="settings-avatar-url"
                          className="block text-[12px] font-bold text-[#484848]"
                        >
                          Avatar Image URL
                        </label>
                        <input
                          id="settings-avatar-url"
                          type="text"
                          value={editAvatar}
                          onChange={(e) => setEditAvatar(e.target.value)}
                          placeholder="https://... or /sites/weverse/..."
                          className="mt-[5px] h-[42px] w-full rounded-[10px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                        />
                      </div>

                      <div className="flex justify-end pt-[4px]">
                        <button
                          type="submit"
                          disabled={savingProfile}
                          className="h-[40px] rounded-[10px] bg-[#00cbd5] px-[20px] text-[13px] font-extrabold text-white hover:bg-[#00b8c1] disabled:opacity-60"
                        >
                          {savingProfile ? "Saving..." : "Save Profile"}
                        </button>
                      </div>
                    </form>
                  </section>

                  {/* Card 2: Account Email & OTP Change */}
                  <section className="rounded-[18px] border border-black/[0.06] bg-white p-[24px] shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-[10px]">
                      <div>
                        <h2 className="m-0 text-[18px] font-extrabold text-black">
                          Account Email
                        </h2>
                        <p className="mb-0 mt-[3px] text-[12px] text-[#666666]">
                          Used for signing in, security alerts, and Email OTP verification.
                        </p>
                      </div>
                      <span className="rounded-full bg-[#e0fbfd] px-[10px] py-[3px] text-[11px] font-extrabold text-[#008b94]">
                        {profile?.emailVerified === false ? "Unverified" : "Verified"}
                      </span>
                    </div>

                    <div className="mt-[14px] flex flex-wrap items-center justify-between gap-[10px] rounded-[12px] border border-black/[0.06] bg-[#f8fafc] px-[14px] py-[12px]">
                      <span className="text-[14px] font-bold text-[#111827]">
                        {displayEmail || "—"}
                      </span>
                      {!emailChangeOpen && (
                        <button
                          type="button"
                          onClick={() => {
                            setEmailChangeOpen(true);
                            setEmailChangeStep("form");
                            setNewEmailInput("");
                            setEmailChangePassword("");
                            setEmailChangeOtp("");
                          }}
                          className="h-[34px] rounded-[8px] border border-black/15 bg-white px-[12px] text-[12px] font-bold text-[#111827] hover:bg-[#f1f5f9]"
                        >
                          Change Email
                        </button>
                      )}
                    </div>

                    {emailChangeOpen && (
                      <div className="mt-[14px] rounded-[14px] border border-[#00cbd5]/30 bg-[#f7feff] p-[16px]">
                        {emailChangeStep === "form" ? (
                          <form
                            onSubmit={(e) => void handleSendChangeEmailOtp(e)}
                            className="space-y-[12px]"
                          >
                            <div>
                              <label className="block text-[12px] font-bold text-[#484848]">
                                New Email Address
                              </label>
                              <input
                                type="email"
                                required
                                value={newEmailInput}
                                onChange={(e) =>
                                  setNewEmailInput(e.target.value)
                                }
                                placeholder="new@email.com"
                                className="mt-[5px] h-[40px] w-full rounded-[10px] border border-[#dcdee4] bg-white px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5]"
                              />
                            </div>
                            <div>
                              <label className="block text-[12px] font-bold text-[#484848]">
                                Current Password
                              </label>
                              <input
                                type="password"
                                required
                                value={emailChangePassword}
                                onChange={(e) =>
                                  setEmailChangePassword(e.target.value)
                                }
                                placeholder="Enter current password"
                                className="mt-[5px] h-[40px] w-full rounded-[10px] border border-[#dcdee4] bg-white px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5]"
                              />
                            </div>
                            <div className="flex flex-wrap gap-[8px]">
                              <button
                                type="submit"
                                disabled={sendingEmailOtp}
                                className="h-[38px] rounded-[9px] bg-[#00cbd5] px-[16px] text-[12px] font-extrabold text-white hover:bg-[#00b8c1] disabled:opacity-60"
                              >
                                {sendingEmailOtp
                                  ? "Sending OTP..."
                                  : "Send Verification Code"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEmailChangeOpen(false)}
                                className="h-[38px] rounded-[9px] border border-[#dcdee4] bg-white px-[14px] text-[12px] font-bold text-[#484848] hover:bg-[#f7f8fa]"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <form
                            onSubmit={(e) => void handleConfirmChangeEmail(e)}
                            className="space-y-[12px]"
                          >
                            <div className="text-[12px] text-[#0b6e75]">
                              Enter the 6-digit code sent to{" "}
                              <strong>
                                {emailChangeMasked || newEmailInput.trim()}
                              </strong>
                              . Existing sessions will be refreshed.
                            </div>
                            <div>
                              <div className="flex items-center justify-between">
                                <label className="block text-[12px] font-bold text-[#484848]">
                                  6-Digit Email OTP
                                </label>
                                <button
                                  type="button"
                                  disabled={
                                    emailChangeCooldown > 0 || sendingEmailOtp
                                  }
                                  onClick={() => void handleSendChangeEmailOtp()}
                                  className="bg-transparent p-0 text-[11px] font-semibold text-[#00b8c1] hover:underline disabled:text-[#94a3b8] disabled:no-underline"
                                >
                                  {sendingEmailOtp
                                    ? "Sending..."
                                    : emailChangeCooldown > 0
                                      ? `Resend in ${emailChangeCooldown}s`
                                      : "Resend code"}
                                </button>
                              </div>
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                required
                                value={emailChangeOtp}
                                onChange={(e) =>
                                  setEmailChangeOtp(
                                    e.target.value.replace(/\D/g, "").slice(0, 6)
                                  )
                                }
                                placeholder="000000"
                                className="mt-[5px] h-[42px] w-full rounded-[10px] border border-[#dcdee4] bg-white px-[12px] text-center font-mono text-[18px] font-bold tracking-[0.3em] text-black outline-none focus:border-[#00cbd5]"
                              />
                            </div>
                            <div className="flex flex-wrap gap-[8px]">
                              <button
                                type="submit"
                                disabled={confirmingEmail}
                                className="h-[38px] rounded-[9px] bg-[#00cbd5] px-[16px] text-[12px] font-extrabold text-white hover:bg-[#00b8c1] disabled:opacity-60"
                              >
                                {confirmingEmail
                                  ? "Confirming..."
                                  : "Confirm Email Change"}
                              </button>
                              <button
                                type="button"
                                disabled={confirmingEmail}
                                onClick={() => setEmailChangeStep("form")}
                                className="h-[38px] rounded-[9px] border border-[#dcdee4] bg-white px-[14px] text-[12px] font-bold text-[#484848] hover:bg-[#f7f8fa]"
                              >
                                Back
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
                  </section>

                  {/* Card 3: Artist Profile (ARTIST role only) */}
                  {isArtistRole && (
                    <section className="rounded-[18px] border border-black/[0.06] bg-white p-[24px] shadow-sm">
                      <h2 className="m-0 text-[18px] font-extrabold text-black">
                        Artist Profile
                      </h2>
                      <p className="mb-0 mt-[3px] text-[12px] text-[#666666]">
                        Update your public stage name, bio, and artist avatar.
                      </p>

                      <form
                        onSubmit={(e) => void handleSaveArtistProfile(e)}
                        className="mt-[14px] space-y-[12px]"
                      >
                        <div>
                          <label className="block text-[12px] font-bold text-[#484848]">
                            Stage Name
                          </label>
                          <input
                            type="text"
                            required
                            value={artistStageName}
                            onChange={(e) => setArtistStageName(e.target.value)}
                            className="mt-[5px] h-[42px] w-full rounded-[10px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[12px] font-bold text-[#484848]">
                            Artist Bio
                          </label>
                          <textarea
                            rows={3}
                            value={artistBio}
                            onChange={(e) => setArtistBio(e.target.value)}
                            className="mt-[5px] w-full rounded-[10px] border border-[#dcdee4] bg-[#f7f8fa] p-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[12px] font-bold text-[#484848]">
                            Artist Avatar URL
                          </label>
                          <input
                            type="text"
                            value={artistAvatar}
                            onChange={(e) => setArtistAvatar(e.target.value)}
                            className="mt-[5px] h-[42px] w-full rounded-[10px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                          />
                        </div>
                        <div className="flex justify-end pt-[4px]">
                          <button
                            type="submit"
                            disabled={savingArtistProfile}
                            className="h-[40px] rounded-[10px] bg-[#e9687e] px-[20px] text-[13px] font-extrabold text-white hover:opacity-90 disabled:opacity-60"
                          >
                            {savingArtistProfile
                              ? "Saving Artist Profile..."
                              : "Save Artist Profile"}
                          </button>
                        </div>
                      </form>
                    </section>
                  )}

                  {/* Card 4: Danger Zone (Account Deactivation) */}
                  <section className="rounded-[18px] border border-[#fe5b58]/30 bg-white p-[24px] shadow-sm">
                    <h2 className="m-0 text-[18px] font-extrabold text-[#b91c1c]">
                      Danger Zone
                    </h2>
                    <p className="mb-0 mt-[3px] text-[12px] text-[#666666]">
                      Deactivating your account disables sign-in and invalidates all active sessions.
                    </p>

                    {isAdminRole ? (
                      <div className="mt-[12px] rounded-[10px] bg-[#f8fafc] px-[12px] py-[10px] text-[12px] font-semibold text-[#475569]">
                        Administrator accounts cannot be self-deactivated.
                      </div>
                    ) : !deactivateOpen ? (
                      <div className="mt-[14px]">
                        <button
                          type="button"
                          onClick={() => {
                            setDeactivateOpen(true);
                            setDeactivateStep("confirm");
                            setDeactivatePassword("");
                            setDeactivateOtp("");
                          }}
                          className="h-[38px] rounded-[9px] border border-[#fe5b58]/40 bg-[#fff5f5] px-[16px] text-[12px] font-extrabold text-[#d63333] hover:bg-[#ffe8e8]"
                        >
                          Deactivate Account...
                        </button>
                      </div>
                    ) : (
                      <div className="mt-[14px] rounded-[14px] border border-[#fe5b58]/30 bg-[#fff8f8] p-[16px]">
                        {deactivateStep === "confirm" ? (
                          <div className="space-y-[12px]">
                            <p className="m-0 text-[12px] leading-[18px] text-[#991b1b]">
                              We will send a 6-digit confirmation code to{" "}
                              <strong>{displayEmail}</strong> before deactivating
                              your account.
                            </p>
                            <div className="flex flex-wrap gap-[8px]">
                              <button
                                type="button"
                                disabled={sendingDeactivateOtp}
                                onClick={() => void handleSendDeactivateOtp()}
                                className="h-[38px] rounded-[9px] bg-[#dc2626] px-[16px] text-[12px] font-extrabold text-white hover:bg-[#b91c1c] disabled:opacity-60"
                              >
                                {sendingDeactivateOtp
                                  ? "Sending OTP..."
                                  : "Send Deactivation OTP"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeactivateOpen(false)}
                                className="h-[38px] rounded-[9px] border border-[#dcdee4] bg-white px-[14px] text-[12px] font-bold text-[#484848] hover:bg-[#f7f8fa]"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <form
                            onSubmit={(e) => void handleConfirmDeactivate(e)}
                            className="space-y-[12px]"
                          >
                            <div className="text-[12px] text-[#991b1b]">
                              Enter your password and the 6-digit OTP sent to{" "}
                              <strong>{deactivateMasked || displayEmail}</strong>.
                            </div>
                            <div>
                              <label className="block text-[12px] font-bold text-[#484848]">
                                Current Password
                              </label>
                              <input
                                type="password"
                                required
                                value={deactivatePassword}
                                onChange={(e) =>
                                  setDeactivatePassword(e.target.value)
                                }
                                placeholder="Enter current password"
                                className="mt-[5px] h-[40px] w-full rounded-[10px] border border-[#dcdee4] bg-white px-[12px] text-[14px] text-black outline-none focus:border-[#dc2626]"
                              />
                            </div>
                            <div>
                              <div className="flex items-center justify-between">
                                <label className="block text-[12px] font-bold text-[#484848]">
                                  6-Digit Email OTP
                                </label>
                                <button
                                  type="button"
                                  disabled={
                                    deactivateCooldown > 0 ||
                                    sendingDeactivateOtp
                                  }
                                  onClick={() => void handleSendDeactivateOtp()}
                                  className="bg-transparent p-0 text-[11px] font-semibold text-[#dc2626] hover:underline disabled:text-[#94a3b8] disabled:no-underline"
                                >
                                  {sendingDeactivateOtp
                                    ? "Sending..."
                                    : deactivateCooldown > 0
                                      ? `Resend in ${deactivateCooldown}s`
                                      : "Resend code"}
                                </button>
                              </div>
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                required
                                value={deactivateOtp}
                                onChange={(e) =>
                                  setDeactivateOtp(
                                    e.target.value.replace(/\D/g, "").slice(0, 6)
                                  )
                                }
                                placeholder="000000"
                                className="mt-[5px] h-[42px] w-full rounded-[10px] border border-[#dcdee4] bg-white px-[12px] text-center font-mono text-[18px] font-bold tracking-[0.3em] text-black outline-none focus:border-[#dc2626]"
                              />
                            </div>
                            <div className="flex flex-wrap gap-[8px]">
                              <button
                                type="submit"
                                disabled={confirmingDeactivate}
                                className="h-[38px] rounded-[9px] bg-[#dc2626] px-[16px] text-[12px] font-extrabold text-white hover:bg-[#b91c1c] disabled:opacity-60"
                              >
                                {confirmingDeactivate
                                  ? "Deactivating..."
                                  : "Confirm Deactivation"}
                              </button>
                              <button
                                type="button"
                                disabled={confirmingDeactivate}
                                onClick={() => setDeactivateOpen(false)}
                                className="h-[38px] rounded-[9px] border border-[#dcdee4] bg-white px-[14px] text-[12px] font-bold text-[#484848] hover:bg-[#f7f8fa]"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
                  </section>
                </>
              )}

              {/* TAB 2: SECURITY & LOGIN */}
              {activeTab === "security" && (
                <>
                  {/* Card 1: Change Password */}
                  <section className="rounded-[18px] border border-black/[0.06] bg-white p-[24px] shadow-sm">
                    <h2 className="m-0 text-[18px] font-extrabold text-black">
                      Change Password
                    </h2>
                    <p className="mb-0 mt-[3px] text-[12px] text-[#666666]">
                      Updating your password invalidates older refresh sessions.
                    </p>

                    <form
                      onSubmit={(e) => void handleChangePassword(e)}
                      className="mt-[16px] space-y-[12px]"
                    >
                      <div>
                        <label className="block text-[12px] font-bold text-[#484848]">
                          Current Password
                        </label>
                        <input
                          type="password"
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Enter current password"
                          className="mt-[5px] h-[42px] w-full rounded-[10px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-[12px] max-[600px]:grid-cols-1">
                        <div>
                          <label className="block text-[12px] font-bold text-[#484848]">
                            New Password
                          </label>
                          <input
                            type="password"
                            required
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="At least 8 characters"
                            className="mt-[5px] h-[42px] w-full rounded-[10px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[12px] font-bold text-[#484848]">
                            Confirm New Password
                          </label>
                          <input
                            type="password"
                            required
                            value={confirmNewPassword}
                            onChange={(e) =>
                              setConfirmNewPassword(e.target.value)
                            }
                            placeholder="Re-enter new password"
                            className="mt-[5px] h-[42px] w-full rounded-[10px] border border-[#dcdee4] bg-[#f7f8fa] px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5] focus:bg-white"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end pt-[4px]">
                        <button
                          type="submit"
                          disabled={savingPassword}
                          className="h-[40px] rounded-[10px] bg-[#141418] px-[20px] text-[13px] font-extrabold text-white hover:bg-[#2a2a30] disabled:opacity-60"
                        >
                          {savingPassword
                            ? "Updating Password..."
                            : "Update Password"}
                        </button>
                      </div>
                    </form>
                  </section>

                  {/* Card 2: Two-Factor Authentication */}
                  <section className="rounded-[18px] border border-black/[0.06] bg-white p-[24px] shadow-sm">
                    <div className="flex items-start justify-between gap-[10px]">
                      <div>
                        <h2 className="m-0 text-[18px] font-extrabold text-black">
                          Two-Factor Authentication (Email OTP)
                        </h2>
                        <p className="mb-0 mt-[3px] text-[12px] text-[#666666]">
                          Require a 6-digit verification code sent to {displayEmail} on every sign-in.
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-[10px] py-[4px] text-[11px] font-extrabold ${
                          profile?.twoFactorEnabled
                            ? "bg-[#e0fbfd] text-[#008b94]"
                            : "bg-[#f1f5f9] text-[#64748b]"
                        }`}
                      >
                        {profile?.twoFactorEnabled ? "Enabled" : "Off"}
                      </span>
                    </div>

                    {twoFaTargetEnable === null ? (
                      <div className="mt-[16px]">
                        <button
                          type="button"
                          disabled={twoFaSending}
                          onClick={() =>
                            void handleRequestTwoFactorOtp(
                              !profile?.twoFactorEnabled
                            )
                          }
                          className={`h-[40px] rounded-[10px] px-[20px] text-[13px] font-extrabold transition-colors disabled:opacity-60 ${
                            profile?.twoFactorEnabled
                              ? "border border-[#fe5b58]/35 bg-[#fff5f5] text-[#d63333] hover:bg-[#ffe8e8]"
                              : "bg-[#00cbd5] text-white hover:bg-[#00b8c1]"
                          }`}
                        >
                          {twoFaSending
                            ? "Sending verification code..."
                            : profile?.twoFactorEnabled
                              ? "Disable 2FA via Email OTP"
                              : "Enable 2FA via Email OTP"}
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => void handleConfirmTwoFactor(e)}
                        className="mt-[16px] space-y-[12px] rounded-[14px] border border-[#00cbd5]/30 bg-[#f7feff] p-[16px]"
                      >
                        <div className="text-[12px] leading-[17px] text-[#0b6e75]">
                          {twoFaTargetEnable ? "Enable" : "Disable"} 2FA: enter
                          your password and the 6-digit code sent to{" "}
                          <strong>{twoFaMaskedEmail || displayEmail}</strong>.
                        </div>
                        <div>
                          <label className="block text-[12px] font-bold text-[#484848]">
                            Current Password
                          </label>
                          <input
                            type="password"
                            required
                            value={twoFaPassword}
                            onChange={(e) => setTwoFaPassword(e.target.value)}
                            placeholder="Enter current password"
                            className="mt-[5px] h-[40px] w-full rounded-[10px] border border-[#dcdee4] bg-white px-[12px] text-[14px] text-black outline-none focus:border-[#00cbd5]"
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between">
                            <label className="block text-[12px] font-bold text-[#484848]">
                              6-Digit Email OTP
                            </label>
                            <button
                              type="button"
                              disabled={twoFaResendCooldown > 0 || twoFaSending}
                              onClick={() =>
                                void handleRequestTwoFactorOtp(twoFaTargetEnable)
                              }
                              className="bg-transparent p-0 text-[11px] font-semibold text-[#00b8c1] hover:underline disabled:text-[#94a3b8] disabled:no-underline"
                            >
                              {twoFaSending
                                ? "Sending..."
                                : twoFaResendCooldown > 0
                                  ? `Resend in ${twoFaResendCooldown}s`
                                  : "Resend code"}
                            </button>
                          </div>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            required
                            value={twoFaOtpCode}
                            onChange={(e) =>
                              setTwoFaOtpCode(
                                e.target.value.replace(/\D/g, "").slice(0, 6)
                              )
                            }
                            placeholder="000000"
                            className="mt-[5px] h-[42px] w-full rounded-[10px] border border-[#dcdee4] bg-white px-[12px] text-center font-mono text-[18px] font-bold tracking-[0.3em] text-black outline-none focus:border-[#00cbd5]"
                          />
                        </div>
                        <div className="flex flex-wrap gap-[8px]">
                          <button
                            type="submit"
                            disabled={twoFaConfirming}
                            className="h-[38px] rounded-[9px] bg-[#00cbd5] px-[18px] text-[12px] font-extrabold text-white hover:bg-[#00b8c1] disabled:opacity-60"
                          >
                            {twoFaConfirming ? "Confirming..." : "Confirm"}
                          </button>
                          <button
                            type="button"
                            disabled={twoFaConfirming}
                            onClick={() => {
                              setTwoFaTargetEnable(null);
                              setTwoFaPassword("");
                              setTwoFaOtpCode("");
                              setTwoFaResendCooldown(0);
                            }}
                            className="h-[38px] rounded-[9px] border border-[#dcdee4] bg-white px-[14px] text-[12px] font-bold text-[#484848] hover:bg-[#f7f8fa]"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </section>

                  {/* Card 3: Active Sessions */}
                  <section className="rounded-[18px] border border-black/[0.06] bg-white p-[24px] shadow-sm">
                    <h2 className="m-0 text-[18px] font-extrabold text-black">
                      Active Sessions
                    </h2>
                    <p className="mb-0 mt-[3px] text-[12px] text-[#666666]">
                      Invalidate all existing access and refresh tokens across every browser and device. You will need to sign in again.
                    </p>

                    {!confirmLogoutAll ? (
                      <div className="mt-[16px]">
                        <button
                          type="button"
                          onClick={() => setConfirmLogoutAll(true)}
                          className="h-[40px] rounded-[10px] border border-black/15 bg-white px-[18px] text-[13px] font-bold text-[#111827] hover:bg-[#f7f8fa]"
                        >
                          Sign out of all devices
                        </button>
                      </div>
                    ) : (
                      <div className="mt-[16px] flex flex-wrap items-center justify-between gap-[12px] rounded-[12px] border border-[#f59e0b]/40 bg-[#fffbeb] p-[14px]">
                        <span className="text-[12px] font-semibold text-[#92400e]">
                          Confirm revoking all active sessions?
                        </span>
                        <div className="flex gap-[8px]">
                          <button
                            type="button"
                            disabled={loggingOutAll}
                            onClick={() => void handleLogoutAllDevices()}
                            className="h-[36px] rounded-[8px] bg-[#141418] px-[14px] text-[12px] font-extrabold text-white hover:bg-[#2a2a30] disabled:opacity-60"
                          >
                            {loggingOutAll ? "Signing out..." : "Yes, Sign Out All"}
                          </button>
                          <button
                            type="button"
                            disabled={loggingOutAll}
                            onClick={() => setConfirmLogoutAll(false)}
                            className="h-[36px] rounded-[8px] border border-black/15 bg-white px-[12px] text-[12px] font-bold text-[#484848]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </section>
                </>
              )}

              {/* TAB 3: NOTIFICATIONS */}
              {activeTab === "notifications" && (
                <section className="rounded-[18px] border border-black/[0.06] bg-white p-[24px] shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-[10px]">
                    <div>
                      <h2 className="m-0 text-[18px] font-extrabold text-black">
                        Notification Preferences
                      </h2>
                      <p className="mb-0 mt-[3px] text-[12px] text-[#666666]">
                        Control which alerts are delivered to your notification center and live stream.
                      </p>
                    </div>
                    <Link
                      href="/notifications"
                      className="text-[12px] font-bold text-[#009ba3] no-underline hover:underline"
                    >
                      Open Notifications →
                    </Link>
                  </div>

                  <div className="mt-[16px] space-y-[10px]">
                    <SettingsToggle
                      checked={notifSettings.notifyArtistUpdates}
                      disabled={loadingNotifSettings || savingNotifSettings}
                      label="Artist Posts & Livestreams"
                      description="New posts and live broadcast alerts from communities you joined."
                      onChange={(next) =>
                        setNotifSettings((prev) => ({
                          ...prev,
                          notifyArtistUpdates: next,
                        }))
                      }
                    />
                    <SettingsToggle
                      checked={notifSettings.notifySocial}
                      disabled={loadingNotifSettings || savingNotifSettings}
                      label="Social Activity & Fan Letters"
                      description="Comments, replies, reactions, new followers, and fan letter activity."
                      onChange={(next) =>
                        setNotifSettings((prev) => ({
                          ...prev,
                          notifySocial: next,
                        }))
                      }
                    />
                    <SettingsToggle
                      checked={notifSettings.notifyDm}
                      disabled={loadingNotifSettings || savingNotifSettings}
                      label="IllitOne Direct Messages"
                      description="New artist messages and DM heart reactions."
                      onChange={(next) =>
                        setNotifSettings((prev) => ({
                          ...prev,
                          notifyDm: next,
                        }))
                      }
                    />
                    <SettingsToggle
                      checked={notifSettings.notifyShopOrders}
                      disabled={loadingNotifSettings || savingNotifSettings}
                      label="Shop Orders & Jelly Wallet"
                      description="Order status changes, payment confirmations, and Jelly balance updates."
                      onChange={(next) =>
                        setNotifSettings((prev) => ({
                          ...prev,
                          notifyShopOrders: next,
                        }))
                      }
                    />
                    <SettingsToggle
                      checked={notifSettings.notifyEvents}
                      disabled={loadingNotifSettings || savingNotifSettings}
                      label="Events & Applications"
                      description="Updates on event applications, approvals, and winners."
                      onChange={(next) =>
                        setNotifSettings((prev) => ({
                          ...prev,
                          notifyEvents: next,
                        }))
                      }
                    />
                    <SettingsToggle
                      checked
                      disabled
                      label="System & Security Alerts"
                      description="Essential account, security, and policy notifications cannot be muted."
                      onChange={() => undefined}
                    />
                  </div>

                  <div className="mt-[18px] flex justify-end">
                    <button
                      type="button"
                      disabled={loadingNotifSettings || savingNotifSettings}
                      onClick={() => void handleSaveNotifSettings()}
                      className="h-[40px] rounded-[10px] bg-[#00cbd5] px-[22px] text-[13px] font-extrabold text-white hover:bg-[#00b8c1] disabled:opacity-60"
                    >
                      {savingNotifSettings
                        ? "Saving..."
                        : "Save Notification Settings"}
                    </button>
                  </div>
                </section>
              )}

              {/* TAB 4: COMMUNITIES */}
              {activeTab === "communities" && (
                <section className="rounded-[18px] border border-black/[0.06] bg-white p-[24px] shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-[10px]">
                    <div>
                      <h2 className="m-0 text-[18px] font-extrabold text-black">
                        Communities &amp; Nicknames
                      </h2>
                      <p className="mb-0 mt-[3px] text-[12px] text-[#666666]">
                        Update your display nickname inside each fandom or leave communities you no longer follow.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSearchDrawerOpen(true)}
                      className="h-[34px] rounded-full bg-[#dffafb] px-[14px] text-[12px] font-extrabold text-[#008b94] hover:bg-[#c8f6f8]"
                    >
                      + Discover Communities
                    </button>
                  </div>

                  {loadingCommunities ? (
                    <p className="mb-0 mt-[16px] text-[13px] text-[#666666]">
                      Loading joined communities...
                    </p>
                  ) : myCommunities.length === 0 ? (
                    <div className="mt-[16px] rounded-[14px] bg-[#f8fafc] p-[24px] text-center text-[13px] text-[#64748b]">
                      You haven&apos;t joined any communities yet.
                    </div>
                  ) : (
                    <div className="mt-[16px] space-y-[10px]">
                      {myCommunities.map((comm) => {
                        const slug = resolveSlugForFandomName(comm.fandomName);
                        const catalogMatch = allArtistsCatalog.find(
                          (a) => a.slug === slug
                        );
                        const avatarImg =
                          comm.bannerUrl || catalogMatch?.logoImage;
                        return (
                          <div
                            key={comm.fandomId}
                            className="flex flex-wrap items-center justify-between gap-[12px] rounded-[14px] border border-black/[0.06] bg-[#fafbfd] p-[14px]"
                          >
                            <div className="flex min-w-0 items-center gap-[12px]">
                              {avatarImg ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={avatarImg}
                                  alt={comm.fandomName}
                                  className="h-[44px] w-[44px] shrink-0 rounded-full object-cover"
                                />
                              ) : (
                                <div className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-[#00cbd5] font-extrabold text-white">
                                  {comm.fandomName.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <Link
                                  href={`/${slug}`}
                                  className="block truncate text-[14px] font-extrabold text-black no-underline hover:underline"
                                >
                                  {comm.fandomName}
                                </Link>
                                <div className="mt-[2px] text-[12px] text-[#64748b]">
                                  Nickname:{" "}
                                  <strong className="text-[#0f172a]">
                                    {comm.myNickname || displayName}
                                  </strong>{" "}
                                  · {comm.myRole}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-[8px]">
                              <button
                                type="button"
                                onClick={() =>
                                  openJoinNicknameModal(slug, "edit", () => {
                                    void loadSettingsData();
                                  })
                                }
                                className="h-[34px] rounded-[8px] border border-black/15 bg-white px-[12px] text-[12px] font-bold text-[#111827] hover:bg-[#f1f5f9]"
                              >
                                Edit Nickname
                              </button>
                              <Link
                                href={`/${slug}`}
                                className="flex h-[34px] items-center rounded-[8px] bg-[#edfcfd] px-[12px] text-[12px] font-bold text-[#008b94] no-underline hover:bg-[#dffafb]"
                              >
                                Visit
                              </Link>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleLeaveCommunity(comm.fandomName)
                                }
                                className="h-[34px] rounded-[8px] border border-[#fe5b58]/35 bg-[#fff5f5] px-[12px] text-[12px] font-bold text-[#d63333] hover:bg-[#ffe8e8]"
                              >
                                Leave
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* TAB 5: PRIVACY & COOKIES */}
              {activeTab === "privacy" && (
                <>
                  <section className="rounded-[18px] border border-black/[0.06] bg-white p-[24px] shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-[10px]">
                      <div>
                        <h2 className="m-0 text-[18px] font-extrabold text-black">
                          Cookie Preferences
                        </h2>
                        <p className="mb-0 mt-[3px] text-[12px] text-[#666666]">
                          Control how IllitOne stores local preference and analytics cookies in this browser.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={openCookieModal}
                        className="h-[34px] rounded-[8px] border border-black/15 bg-white px-[12px] text-[12px] font-bold text-[#334155] hover:bg-[#f7f8fa]"
                      >
                        Open Detailed Modal
                      </button>
                    </div>

                    <div className="mt-[16px] space-y-[10px]">
                      {COOKIE_CATEGORIES.map((category) => {
                        const checked = category.required
                          ? true
                          : Boolean(
                              cookiePreferences[
                                category.key as keyof CookiePreferences
                              ]
                            );
                        return (
                          <SettingsToggle
                            key={category.key}
                            checked={checked}
                            disabled={category.required}
                            label={
                              category.required
                                ? `${category.title} (Required)`
                                : category.title
                            }
                            description={category.description}
                            onChange={(next) => {
                              if (!category.required) {
                                handleUpdateCookieToggle(
                                  category.key as keyof CookiePreferences,
                                  next
                                );
                              }
                            }}
                          />
                        );
                      })}
                    </div>
                  </section>

                  <section className="rounded-[18px] border border-black/[0.06] bg-white p-[24px] shadow-sm">
                    <h2 className="m-0 text-[18px] font-extrabold text-black">
                      Legal &amp; Policies
                    </h2>
                    <div className="mt-[14px] grid grid-cols-3 gap-[10px] max-[600px]:grid-cols-1">
                      <Link
                        href="/policies/terms-of-use"
                        className="rounded-[12px] border border-black/[0.06] bg-[#fafbfd] p-[14px] text-[13px] font-bold text-[#111827] no-underline hover:bg-[#f0fdff]"
                      >
                        Terms of Use →
                      </Link>
                      <Link
                        href="/policies/privacy-policy"
                        className="rounded-[12px] border border-black/[0.06] bg-[#fafbfd] p-[14px] text-[13px] font-bold text-[#111827] no-underline hover:bg-[#f0fdff]"
                      >
                        Privacy Policy →
                      </Link>
                      <Link
                        href="/policies/cookie-policy"
                        className="rounded-[12px] border border-black/[0.06] bg-[#fafbfd] p-[14px] text-[13px] font-bold text-[#111827] no-underline hover:bg-[#f0fdff]"
                      >
                        Cookie Policy →
                      </Link>
                    </div>
                  </section>
                </>
              )}
            </div>
          </div>
        )}

        <div className="mt-[48px]">
          <WeverseFooter onOpenCookieSettings={openCookieModal} />
        </div>
      </main>
    </div>
  );
}
