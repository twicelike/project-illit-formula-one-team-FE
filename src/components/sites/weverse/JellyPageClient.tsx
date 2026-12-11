"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  formatUsdCents,
  generateIdempotencyKey,
  paymentApi,
  walletApi,
  type JellyPackDto,
  type TransactionDto,
} from "@/lib/shopApi";
import { JELLY_PACKS } from "./community-data";
import {
  DmMessageIcon,
  JellySquircleIcon,
  MenuIcon,
  SparkleIcon,
  WeverseMarkSquareIcon,
} from "./icons";
import { NotificationBellButton } from "./NotificationBellButton";
import { SearchCommunitiesDrawer } from "./SearchCommunitiesDrawer";
import { useWeverseApp } from "./WeverseAppProvider";
import { WeverseFooter } from "./WeverseFooter";
import { WeverseGlobalMenuDrawer } from "./WeverseGlobalMenuDrawer";

const TX_TYPE_FILTERS = [
  { key: "", label: "All" },
  { key: "TOPUP", label: "Top-up" },
  { key: "ORDER_PAYMENT", label: "Order Payment" },
  { key: "ORDER_REFUND", label: "Refund" },
  { key: "FEATURE_PURCHASE", label: "Feature" },
];

const FALLBACK_GUEST_PACKS: JellyPackDto[] = JELLY_PACKS.map((p) => ({
  packId: p.id,
  name: `${p.amount} Jelly Pack`,
  jellyAmount: p.amount,
  bonusJelly: p.bonus,
  totalJelly: p.amount + p.bonus,
  priceCents: Math.round(p.priceUsd * 100),
  badge: p.popular ? "BEST" : null,
}));

function formatDate(iso?: string | null): string {
  if (!iso) return "";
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

export function JellyPageClient() {
  const {
    user,
    authHydrated,
    walletBalance,
    jellyRateCents,
    refreshWallet,
    openLoginModal,
    openDmHome,
    openCookieModal,
    showToast,
  } = useWeverseApp();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [packs, setPacks] = useState<JellyPackDto[]>(FALLBACK_GUEST_PACKS);
  const [transactions, setTransactions] = useState<TransactionDto[]>([]);
  const [txType, setTxType] = useState("");
  const [txPage, setTxPage] = useState(0);
  const [txTotalPages, setTxTotalPages] = useState(0);
  const [loadingTx, setLoadingTx] = useState(false);
  const [purchasingPackId, setPurchasingPackId] = useState<string | null>(null);
  const [stripeEnabled, setStripeEnabled] = useState(false);
  const [topupMethod, setTopupMethod] = useState<"STRIPE" | "SANDBOX">(
    "SANDBOX"
  );

  const loadAuthenticatedWalletData = useCallback(async () => {
    if (!user?.id) {
      setPacks(FALLBACK_GUEST_PACKS);
      setTransactions([]);
      setTxTotalPages(0);
      return;
    }
    setLoadingTx(true);
    try {
      const [officialPacks, txPageRes] = await Promise.all([
        walletApi.getOfficialPacks(),
        walletApi.getMyTransactions({
          type: txType || undefined,
          page: txPage,
          size: 10,
        }),
        refreshWallet(),
      ]);
      if (officialPacks && officialPacks.length > 0) {
        setPacks(officialPacks);
      }
      setTransactions(txPageRes.items ?? txPageRes.content ?? []);
      setTxTotalPages(txPageRes.totalPages ?? 0);
    } catch {
      // Keep fallback packs if endpoint fails
    } finally {
      setLoadingTx(false);
    }
  }, [user?.id, txType, txPage, refreshWallet]);

  useEffect(() => {
    let active = true;
    paymentApi
      .getConfig()
      .then((cfg) => {
        if (!active) return;
        const enabled = Boolean(cfg?.stripeEnabled);
        setStripeEnabled(enabled);
        if (enabled) {
          setTopupMethod("STRIPE");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authHydrated) return;
    if (user?.id) {
      const params = new URLSearchParams(window.location.search);
      const topupState = params.get("topup");
      const sessionId = params.get("session_id");
      if (topupState === "success" && sessionId) {
        paymentApi
          .verifyStripeSession(sessionId)
          .then(async (res) => {
            if (res.completed) {
              showToast("Stripe top-up verified! Jelly added to your wallet.");
            } else {
              showToast(`Stripe status: ${res.stripePaymentStatus}`);
            }
            await loadAuthenticatedWalletData();
          })
          .catch((err) => {
            showToast(
              err instanceof Error
                ? err.message
                : "Could not verify Stripe top-up yet."
            );
            void loadAuthenticatedWalletData();
          })
          .finally(() => {
            window.history.replaceState({}, "", window.location.pathname);
          });
        return;
      }
      if (topupState === "cancelled") {
        showToast("Stripe top-up was cancelled.");
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
    void loadAuthenticatedWalletData();
  }, [authHydrated, user?.id, loadAuthenticatedWalletData, showToast]);

  const handleTopup = async (pack: JellyPackDto) => {
    if (!user) {
      openLoginModal(() => {
        void loadAuthenticatedWalletData();
      });
      return;
    }
    setPurchasingPackId(pack.packId);
    try {
      if (topupMethod === "STRIPE" && stripeEnabled) {
        const session = await paymentApi.createWalletStripeSession(
          pack.packId,
          generateIdempotencyKey("stripe-topup")
        );
        if (!session.checkoutUrl) {
          throw new Error("Missing Stripe checkout URL");
        }
        window.location.assign(session.checkoutUrl);
        return;
      }

      const res = await walletApi.topup({
        packId: pack.packId,
        gatewayName: "SANDBOX",
        idempotencyKey: generateIdempotencyKey("topup"),
      });
      showToast(
        `+${pack.totalJelly} J added! New balance: ${res.wallet.balance.toLocaleString()} J`
      );
      await loadAuthenticatedWalletData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Top-up failed. Please try again."
      );
    } finally {
      setPurchasingPackId(null);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black">
      {/* Top 56px Header */}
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
          <strong className="text-[19px] font-extrabold leading-[24px] text-black">
            Jelly Wallet &amp; Shop
          </strong>
        </div>

        <div className="flex items-center gap-[6px]">
          <Link
            href="/shop"
            className="hidden h-[36px] items-center rounded-full border border-black/10 bg-white px-[12px] text-[12px] font-bold text-black no-underline hover:bg-[#f7f8fa] sm:inline-flex"
          >
            IllitOne Shop
          </Link>
          <NotificationBellButton variant="light" />
          <button
            type="button"
            onClick={openDmHome}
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

      <div className="pt-[56px] max-[673px]:pt-[48px]">
        <main className="mx-auto max-w-[960px] px-[20px] pb-[64px] pt-[28px] max-[673px]:px-[16px]">
          {/* Jelly Balance Summary Hero */}
          <section className="wev-community-card flex flex-wrap items-center justify-between gap-[20px] bg-gradient-to-r from-[#dffafb] via-white to-[#edf3ff] p-[28px] max-[673px]:p-[20px]">
            <div className="flex items-center gap-[16px]">
              <JellySquircleIcon className="h-[52px] w-[52px] shrink-0 text-[#00cbd5]" />
              <div>
                <span className="text-[12px] font-bold uppercase tracking-wide text-[#009ba3]">
                  IllitOne Digital Currency (1 J = {formatUsdCents(jellyRateCents)})
                </span>
                <h1 className="m-0 mt-[2px] text-[28px] font-extrabold leading-[34px] text-black max-[673px]:text-[22px]">
                  {user
                    ? `${walletBalance.toLocaleString()} J`
                    : "Sign in to view Jelly"}
                </h1>
                <p className="mb-0 mt-[4px] text-[13px] text-[#666666]">
                  {user
                    ? `Signed in as ${user.nickname} · Value ≈ ${formatUsdCents(
                        walletBalance * jellyRateCents
                      )}`
                    : "Sign in to top up your Jelly wallet and check out on IllitOne Shop."}
                </p>
              </div>
            </div>

            {!user && (
              <button
                type="button"
                onClick={() => openLoginModal()}
                className="h-[42px] rounded-full bg-[#00cbd5] px-[22px] text-[14px] font-extrabold text-white hover:bg-[#00b8c1]"
              >
                Sign In to Wallet
              </button>
            )}
          </section>

          {/* Recharge Packs */}
          <section className="mt-[28px]">
            <div className="mb-[16px] flex flex-wrap items-center justify-between gap-[10px]">
              <h2 className="m-0 text-[18px] font-extrabold text-black">
                Recharge Jelly Packs
              </h2>
              <div className="flex items-center gap-[6px]">
                <button
                  type="button"
                  disabled={!stripeEnabled}
                  onClick={() => setTopupMethod("STRIPE")}
                  title={
                    stripeEnabled
                      ? "Pay with Credit / Debit Card via Stripe"
                      : "Set STRIPE_SECRET_KEY in Backend to enable Stripe"
                  }
                  className={`h-[32px] rounded-full px-[14px] text-[12px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                    topupMethod === "STRIPE"
                      ? "bg-[#635bff] text-white"
                      : "border border-[#dce0e8] bg-white text-[#444444]"
                  }`}
                >
                  Stripe Card (USD)
                </button>
                <button
                  type="button"
                  onClick={() => setTopupMethod("SANDBOX")}
                  className={`h-[32px] rounded-full px-[14px] text-[12px] font-bold transition-colors ${
                    topupMethod === "SANDBOX"
                      ? "bg-black text-white"
                      : "border border-[#dce0e8] bg-white text-[#444444]"
                  }`}
                >
                  Sandbox Instant
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-[16px] max-[820px]:grid-cols-2 max-[520px]:grid-cols-1">
              {packs.map((pack) => {
                const isBest = Boolean(pack.badge);
                const busy = purchasingPackId === pack.packId;
                return (
                  <div
                    key={pack.packId}
                    className={`relative flex flex-col rounded-[16px] border p-[20px] transition-shadow hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] ${
                      isBest
                        ? "border-[#00cbd5] bg-[#dffafb]/20"
                        : "border-[#ebedf2] bg-white"
                    }`}
                  >
                    {pack.badge && (
                      <span className="absolute right-[16px] top-[16px] inline-flex items-center gap-[4px] rounded-full bg-[#dffafb] px-[9px] py-[3px] text-[10px] font-extrabold text-[#009ba3]">
                        <SparkleIcon className="h-[10px] w-[10px]" />
                        <span>{pack.badge}</span>
                      </span>
                    )}

                    <div className="flex items-center gap-[10px]">
                      <JellySquircleIcon className="h-[32px] w-[32px] text-[#00cbd5]" />
                      <div>
                        <strong className="block text-[20px] font-extrabold text-black">
                          {pack.jellyAmount} J
                        </strong>
                        {pack.bonusJelly > 0 ? (
                          <span className="text-[12px] font-bold text-[#00b8c1]">
                            +{pack.bonusJelly} Bonus J
                          </span>
                        ) : (
                          <span className="text-[12px] text-[#8e8e8e]">
                            {pack.name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-[20px] flex items-center justify-between border-t border-black/[0.05] pt-[14px]">
                      <span className="text-[16px] font-extrabold text-black">
                        {formatUsdCents(pack.priceCents)}
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleTopup(pack)}
                        className="h-[36px] rounded-full bg-black px-[16px] text-[12px] font-bold text-white transition-colors hover:bg-[#00cbd5] disabled:opacity-50"
                      >
                        {busy ? "Processing..." : `Recharge +${pack.totalJelly} J`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Transaction Ledger */}
          {user && (
            <section className="mt-[32px]">
              <div className="flex flex-wrap items-center justify-between gap-[10px]">
                <h2 className="m-0 text-[18px] font-extrabold text-black">
                  Wallet Transaction History
                </h2>
                <div className="flex flex-wrap gap-[6px]">
                  {TX_TYPE_FILTERS.map((opt) => (
                    <button
                      key={opt.key || "all"}
                      type="button"
                      onClick={() => {
                        setTxType(opt.key);
                        setTxPage(0);
                      }}
                      className={`h-[30px] rounded-full px-[12px] text-[12px] font-bold ${
                        txType === opt.key
                          ? "bg-black text-white"
                          : "bg-[#f3f5f8] text-[#555555] hover:bg-[#e5e8ee]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-[14px] overflow-hidden rounded-[16px] border border-[#ebedf2]">
                {loadingTx ? (
                  <div className="p-[24px] text-center text-[13px] text-[#8e8e8e]">
                    Loading transactions...
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="p-[28px] text-center text-[13px] text-[#8e8e8e]">
                    No wallet transactions found yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-[13px]">
                      <thead className="bg-[#f7f8fa] text-[11px] font-extrabold uppercase text-[#666666]">
                        <tr>
                          <th className="px-[16px] py-[12px]">Type</th>
                          <th className="px-[16px] py-[12px]">Details</th>
                          <th className="px-[16px] py-[12px]">Amount</th>
                          <th className="px-[16px] py-[12px]">Balance After</th>
                          <th className="px-[16px] py-[12px]">Status</th>
                          <th className="px-[16px] py-[12px]">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.map((tx) => {
                          const isPositive = tx.signedAmount >= 0;
                          return (
                            <tr
                              key={tx.id}
                              className="border-t border-[#ebedf2] hover:bg-[#fafbfc]"
                            >
                              <td className="px-[16px] py-[12px] font-bold text-black">
                                {tx.type}
                              </td>
                              <td className="px-[16px] py-[12px] text-[#555555]">
                                {tx.paymentContent || tx.gatewayName || "-"}
                              </td>
                              <td
                                className={`px-[16px] py-[12px] font-extrabold ${
                                  isPositive
                                    ? "text-[#008d94]"
                                    : "text-[#c62828]"
                                }`}
                              >
                                {isPositive
                                  ? `+${tx.signedAmount}`
                                  : tx.signedAmount}{" "}
                                J
                              </td>
                              <td className="px-[16px] py-[12px] font-semibold text-black">
                                {tx.balanceAfter != null
                                  ? `${tx.balanceAfter.toLocaleString()} J`
                                  : "-"}
                              </td>
                              <td className="px-[16px] py-[12px]">
                                <span
                                  className={`rounded-full px-[8px] py-[2px] text-[11px] font-bold ${
                                    tx.status === "COMPLETED"
                                      ? "bg-[#e8f5e9] text-[#2e7d32]"
                                      : "bg-[#ffebee] text-[#c62828]"
                                  }`}
                                >
                                  {tx.status}
                                </span>
                              </td>
                              <td className="px-[16px] py-[12px] text-[#777777]">
                                {formatDate(tx.createdAt)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {txTotalPages > 1 && (
                <div className="mt-[14px] flex items-center justify-end gap-[8px]">
                  <button
                    type="button"
                    disabled={txPage === 0}
                    onClick={() => setTxPage((p) => Math.max(0, p - 1))}
                    className="h-[32px] rounded-full border border-[#dce0e8] px-[14px] text-[12px] font-bold disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <span className="text-[12px] font-bold text-[#666666]">
                    {txPage + 1} / {txTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={txPage + 1 >= txTotalPages}
                    onClick={() => setTxPage((p) => p + 1)}
                    className="h-[32px] rounded-full border border-[#dce0e8] px-[14px] text-[12px] font-bold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Where to use Jelly */}
          <section className="mt-[32px] grid grid-cols-2 gap-[16px] max-[673px]:grid-cols-1">
            <div className="rounded-[16px] border border-[#ebedf2] bg-[#f7f8fa] p-[20px]">
              <strong className="block text-[16px] font-bold text-black">
                IllitOne Shop Checkout
              </strong>
              <p className="mb-0 mt-[6px] text-[13px] leading-[19px] text-[#666666]">
                Pay instantly for albums, official light sticks, and artist
                merch using your Jelly Wallet balance.
              </p>
              <Link
                href="/shop"
                className="mt-[14px] inline-flex h-[36px] items-center rounded-full bg-[#00cbd5] px-[16px] text-[12px] font-bold text-white no-underline hover:bg-[#00b8c1]"
              >
                Browse IllitOne Shop →
              </Link>
            </div>

            <div className="rounded-[16px] border border-[#ebedf2] bg-[#f7f8fa] p-[20px]">
              <strong className="block text-[16px] font-bold text-black">
                IllitOne DM &amp; Fan Letters
              </strong>
              <p className="mb-0 mt-[6px] text-[13px] leading-[19px] text-[#666666]">
                Exchange 1:1 private messages and unlock premium decorated Fan
                Letter templates.
              </p>
              <button
                type="button"
                onClick={openDmHome}
                className="mt-[14px] h-[36px] rounded-full bg-black px-[16px] text-[12px] font-bold text-white hover:bg-[#282828]"
              >
                Open IllitOne DM →
              </button>
            </div>
          </section>
        </main>

        <WeverseFooter onOpenCookieSettings={openCookieModal} />
      </div>
    </div>
  );
}
