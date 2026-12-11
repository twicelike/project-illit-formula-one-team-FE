"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  formatUsdCents,
  generateIdempotencyKey,
  paymentApi,
  shopCatalogApi,
  shopOrderApi,
  type AddCartItemInput,
  type VoucherDto,
  type VoucherPreviewDto,
} from "@/lib/shopApi";
import {
  DmMessageIcon,
  JellySquircleIcon,
  MenuIcon,
  WeverseMarkSquareIcon,
} from "./icons";
import { NotificationBellButton } from "./NotificationBellButton";
import { SearchCommunitiesDrawer } from "./SearchCommunitiesDrawer";
import { useWeverseApp } from "./WeverseAppProvider";
import { WeverseFooter } from "./WeverseFooter";
import { WeverseGlobalMenuDrawer } from "./WeverseGlobalMenuDrawer";

interface CheckoutDisplayItem {
  skuId: number;
  productName: string;
  skuLabel: string;
  thumbnailUrl: string;
  unitPriceCents: number;
  quantity: number;
}

export function CheckoutPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const buyNowSkuIdParam = searchParams.get("buyNowSkuId");
  const buyNowQtyParam = searchParams.get("qty");

  const buyNowSkuId = buyNowSkuIdParam ? Number(buyNowSkuIdParam) : null;
  const buyNowQty = buyNowQtyParam ? Math.max(1, Number(buyNowQtyParam) || 1) : 1;
  const isBuyNow = Boolean(buyNowSkuId && Number.isFinite(buyNowSkuId) && buyNowSkuId > 0);

  const {
    user,
    authHydrated,
    cart,
    walletBalance,
    jellyRateCents,
    refreshCart,
    refreshWallet,
    openLoginModal,
    openDmHome,
    openCookieModal,
    showToast,
  } = useWeverseApp();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [buyNowItems, setBuyNowItems] = useState<CheckoutDisplayItem[]>([]);
  const [loadingBuyNow, setLoadingBuyNow] = useState(false);

  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "WALLET_JELLY" | "STRIPE" | "SANDBOX_CARD" | "COD"
  >("WALLET_JELLY");
  const [stripeEnabled, setStripeEnabled] = useState(false);

  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string>("");
  const [publicVouchers, setPublicVouchers] = useState<VoucherDto[]>([]);
  const [preview, setPreview] = useState<VoucherPreviewDto | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey("ord"));

  useEffect(() => {
    if (user?.nickname && !recipientName) {
      setRecipientName(user.nickname);
    }
  }, [user?.nickname, recipientName]);

  // Load payment gateway config & public vouchers
  useEffect(() => {
    let active = true;
    paymentApi
      .getConfig()
      .then((cfg) => {
        if (active) setStripeEnabled(Boolean(cfg?.stripeEnabled));
      })
      .catch(() => {});
    shopCatalogApi
      .listPublicVouchers()
      .then((list) => {
        if (active) setPublicVouchers(list ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Resolve Buy Now SKU details if buyNowSkuId is passed
  useEffect(() => {
    if (!isBuyNow || !buyNowSkuId) {
      setBuyNowItems([]);
      return;
    }
    let active = true;
    setLoadingBuyNow(true);
    (async () => {
      try {
        // Search across published products to find the matching SKU
        const catalog = await shopCatalogApi.listProducts({ page: 0, size: 120 });
        const all = catalog.items ?? catalog.content ?? [];
        for (const summary of all) {
          const detail = await shopCatalogApi.getProductDetail(summary.slug);
          const matchedSku = detail.skus.find((s) => s.id === buyNowSkuId);
          if (matchedSku) {
            if (active) {
              setBuyNowItems([
                {
                  skuId: matchedSku.id,
                  productName: detail.name,
                  skuLabel:
                    Object.values(matchedSku.attributeCombination || {}).join(
                      " / "
                    ) || matchedSku.code,
                  thumbnailUrl:
                    matchedSku.imageUrl ||
                    detail.thumbnailUrl ||
                    "/sites/weverse/hero/slide-15.webp",
                  unitPriceCents: matchedSku.price,
                  quantity: buyNowQty,
                },
              ]);
            }
            return;
          }
        }
      } catch {
        // Ignore error
      } finally {
        if (active) setLoadingBuyNow(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isBuyNow, buyNowSkuId, buyNowQty]);

  const checkoutItems: CheckoutDisplayItem[] = useMemo(() => {
    if (isBuyNow) return buyNowItems;
    return cart
      .filter((c) => typeof c.skuId === "number" && c.skuId > 0)
      .map((c) => ({
        skuId: c.skuId as number,
        productName: c.name,
        skuLabel: c.skuLabel || "",
        thumbnailUrl: c.image,
        unitPriceCents: Math.round(c.priceUsd * 100),
        quantity: c.quantity,
      }));
  }, [isBuyNow, buyNowItems, cart]);

  const apiOrderItems: AddCartItemInput[] | undefined = useMemo(() => {
    if (!isBuyNow) return undefined;
    return checkoutItems.map((i) => ({ skuId: i.skuId, quantity: i.quantity }));
  }, [isBuyNow, checkoutItems]);

  const fetchPreview = useCallback(
    async (codeToApply?: string) => {
      if (!user || checkoutItems.length === 0) return;
      setPreviewLoading(true);
      try {
        const res = await shopOrderApi.previewVoucher({
          voucherCode: codeToApply || undefined,
          items: apiOrderItems,
        });
        setPreview(res);
      } catch (err) {
        if (codeToApply) {
          showToast(
            err instanceof Error ? err.message : "Invalid voucher code"
          );
        }
      } finally {
        setPreviewLoading(false);
      }
    },
    [user, checkoutItems.length, apiOrderItems, showToast]
  );

  useEffect(() => {
    if (!authHydrated || !user || checkoutItems.length === 0) return;
    void fetchPreview(appliedVoucherCode);
  }, [authHydrated, user, checkoutItems.length, appliedVoucherCode, fetchPreview]);

  const fallbackSubtotal = checkoutItems.reduce(
    (sum, i) => sum + i.unitPriceCents * i.quantity,
    0
  );
  const subtotalCents = preview?.subtotal ?? fallbackSubtotal;
  const discountCents = preview?.discountAmount ?? 0;
  const shippingCents =
    preview?.shippingFee ?? (fallbackSubtotal >= 8000 ? 0 : 500);
  const totalCents =
    preview?.totalAmount ?? Math.max(0, fallbackSubtotal - discountCents + shippingCents);
  const requiredJelly =
    preview?.requiredJelly ??
    Math.ceil(totalCents / Math.max(1, jellyRateCents));

  const insufficientJelly =
    paymentMethod === "WALLET_JELLY" && walletBalance < requiredJelly;

  const handleApplyVoucher = () => {
    const trimmed = voucherInput.trim();
    setAppliedVoucherCode(trimmed);
    void fetchPreview(trimmed);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!user) {
      openLoginModal();
      return;
    }
    if (checkoutItems.length === 0) {
      setFormError("Your checkout list is empty.");
      return;
    }
    if (!recipientName.trim()) {
      setFormError("Recipient name is required.");
      return;
    }
    if (!/^[0-9+\-\s()]{7,20}$/.test(recipientPhone.trim())) {
      setFormError("Please enter a valid recipient phone number.");
      return;
    }
    if (!shippingAddress.trim()) {
      setFormError("Shipping address is required.");
      return;
    }
    if (insufficientJelly) {
      setFormError(
        `Insufficient Jelly balance (${walletBalance} J < ${requiredJelly} J). Please recharge or pick another payment method.`
      );
      return;
    }

    setPlacingOrder(true);
    try {
      const order = await shopOrderApi.createOrder({
        idempotencyKey: idempotencyKeyRef.current,
        paymentMethod,
        voucherCode: preview?.voucherApplied
          ? preview.voucherCode || appliedVoucherCode
          : appliedVoucherCode || undefined,
        recipientName: recipientName.trim(),
        recipientPhone: recipientPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        note: note.trim() || undefined,
        items: apiOrderItems,
      });
      await Promise.all([refreshCart(), refreshWallet()]);

      if (paymentMethod === "STRIPE") {
        try {
          const session = await paymentApi.createOrderStripeSession(order.id);
          if (session.checkoutUrl) {
            window.location.assign(session.checkoutUrl);
            return;
          }
          showToast("Stripe checkout URL unavailable. Complete payment from order detail.");
        } catch (stripeErr) {
          showToast(
            stripeErr instanceof Error
              ? stripeErr.message
              : "Could not initialize Stripe checkout. Retry from order detail."
          );
        }
        router.push(`/shop/orders/${order.id}`);
        return;
      }

      showToast(`Order ${order.orderCode} placed successfully!`);
      router.push(`/shop/orders/${order.id}`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to place order.";
      setFormError(msg);
      showToast(msg);
      // Generate a fresh key if the previous attempt failed with validation/conflict
      idempotencyKeyRef.current = generateIdempotencyKey("ord");
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black">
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
          <strong className="text-[19px] font-extrabold text-black">
            Checkout
          </strong>
        </div>

        <div className="flex items-center gap-[6px]">
          <Link
            href="/shop"
            className="inline-flex h-[36px] items-center rounded-full border border-black/10 px-[12px] text-[12px] font-bold text-black no-underline hover:bg-[#f7f8fa]"
          >
            Back to Shop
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
        <main className="mx-auto max-w-[1060px] px-[20px] pb-[64px] pt-[28px] max-[673px]:px-[16px]">
          {!authHydrated || loadingBuyNow ? (
            <div className="h-[320px] animate-pulse rounded-[16px] bg-[#f7f8fa]" />
          ) : !user ? (
            <div className="rounded-[20px] border border-[#ebedf2] bg-[#f7f8fa] p-[48px] text-center">
              <h1 className="m-0 text-[22px] font-extrabold text-black">
                Sign in to Complete Your Order
              </h1>
              <p className="mt-[8px] text-[14px] text-[#666666]">
                Your bag items will automatically sync to your account upon sign in.
              </p>
              <button
                type="button"
                onClick={() => openLoginModal()}
                className="mt-[16px] h-[42px] rounded-full bg-[#00cbd5] px-[24px] text-[14px] font-extrabold text-white hover:bg-[#00b8c1]"
              >
                Sign In
              </button>
            </div>
          ) : checkoutItems.length === 0 ? (
            <div className="rounded-[20px] border border-[#ebedf2] bg-[#f7f8fa] p-[48px] text-center">
              <h1 className="m-0 text-[22px] font-extrabold text-black">
                No Items to Checkout
              </h1>
              <Link
                href="/shop"
                className="mt-[16px] inline-flex h-[40px] items-center rounded-full bg-black px-[20px] text-[13px] font-bold text-white no-underline hover:bg-[#00cbd5]"
              >
                Browse IllitOne Shop
              </Link>
            </div>
          ) : (
            <form
              onSubmit={(e) => void handlePlaceOrder(e)}
              className="grid grid-cols-12 gap-[24px] max-[860px]:grid-cols-1"
            >
              {/* Left 7 columns: Shipping & Payment */}
              <div className="col-span-7 space-y-[20px] max-[860px]:col-span-1">
                <section className="rounded-[16px] border border-[#ebedf2] p-[20px]">
                  <h2 className="m-0 text-[18px] font-extrabold text-black">
                    Shipping Information
                  </h2>
                  <div className="mt-[14px] space-y-[12px]">
                    <div>
                      <label className="block text-[12px] font-bold text-[#555555]">
                        Recipient Name *
                      </label>
                      <input
                        type="text"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="Full name"
                        className="mt-[4px] h-[40px] w-full rounded-[10px] border border-[#dce0e8] px-[12px] text-[14px] outline-none focus:border-[#00cbd5]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-bold text-[#555555]">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        value={recipientPhone}
                        onChange={(e) => setRecipientPhone(e.target.value)}
                        placeholder="e.g. 0901234567"
                        className="mt-[4px] h-[40px] w-full rounded-[10px] border border-[#dce0e8] px-[12px] text-[14px] outline-none focus:border-[#00cbd5]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-bold text-[#555555]">
                        Shipping Address *
                      </label>
                      <textarea
                        rows={3}
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        placeholder="Street address, ward, district, city"
                        className="mt-[4px] w-full rounded-[10px] border border-[#dce0e8] p-[12px] text-[14px] outline-none focus:border-[#00cbd5]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-bold text-[#555555]">
                        Delivery Note (Optional)
                      </label>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Leave at front desk, call on arrival..."
                        className="mt-[4px] h-[40px] w-full rounded-[10px] border border-[#dce0e8] px-[12px] text-[14px] outline-none focus:border-[#00cbd5]"
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-[16px] border border-[#ebedf2] p-[20px]">
                  <h2 className="m-0 text-[18px] font-extrabold text-black">
                    Payment Method
                  </h2>
                  <div className="mt-[14px] space-y-[10px]">
                    <label
                      className={`flex cursor-pointer items-center justify-between rounded-[12px] border p-[14px] ${
                        paymentMethod === "WALLET_JELLY"
                          ? "border-[#00cbd5] bg-[#dffafb]/30"
                          : "border-[#ebedf2]"
                      }`}
                    >
                      <div className="flex items-center gap-[10px]">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === "WALLET_JELLY"}
                          onChange={() => setPaymentMethod("WALLET_JELLY")}
                        />
                        <JellySquircleIcon className="h-[24px] w-[24px] text-[#00cbd5]" />
                        <div>
                          <strong className="block text-[14px] font-bold">
                            Jelly Wallet ({requiredJelly} J)
                          </strong>
                          <span className="text-[12px] text-[#666666]">
                            Available balance: {walletBalance.toLocaleString()} J (1 J ={" "}
                            {formatUsdCents(jellyRateCents)})
                          </span>
                        </div>
                      </div>
                      {insufficientJelly && (
                        <Link
                          href="/jelly"
                          className="text-[12px] font-extrabold text-[#009ba3] underline"
                        >
                          Recharge
                        </Link>
                      )}
                    </label>

                    <label
                      className={`flex items-center justify-between gap-[10px] rounded-[12px] border p-[14px] ${
                        !stripeEnabled
                          ? "cursor-not-allowed border-[#ebedf2] bg-[#fafbfc] opacity-60"
                          : paymentMethod === "STRIPE"
                            ? "cursor-pointer border-[#635bff] bg-[#635bff]/[0.06]"
                            : "cursor-pointer border-[#ebedf2]"
                      }`}
                    >
                      <div className="flex items-center gap-[10px]">
                        <input
                          type="radio"
                          name="paymentMethod"
                          disabled={!stripeEnabled}
                          checked={paymentMethod === "STRIPE"}
                          onChange={() => setPaymentMethod("STRIPE")}
                        />
                        <div>
                          <strong className="block text-[14px] font-bold">
                            Credit / Debit Card (Stripe)
                          </strong>
                          <span className="text-[12px] text-[#666666]">
                            {stripeEnabled
                              ? `Pay securely via Stripe Checkout (${formatUsdCents(totalCents)})`
                              : "Configure STRIPE_SECRET_KEY on backend to enable"}
                          </span>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#635bff]/10 px-[10px] py-[3px] text-[10px] font-extrabold text-[#635bff]">
                        STRIPE
                      </span>
                    </label>

                    <label
                      className={`flex cursor-pointer items-center gap-[10px] rounded-[12px] border p-[14px] ${
                        paymentMethod === "SANDBOX_CARD"
                          ? "border-[#00cbd5] bg-[#dffafb]/30"
                          : "border-[#ebedf2]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "SANDBOX_CARD"}
                        onChange={() => setPaymentMethod("SANDBOX_CARD")}
                      />
                      <div>
                        <strong className="block text-[14px] font-bold">
                          Sandbox Card (Instant Payment)
                        </strong>
                        <span className="text-[12px] text-[#666666]">
                          Simulated card payment gateway ({formatUsdCents(totalCents)})
                        </span>
                      </div>
                    </label>

                    <label
                      className={`flex cursor-pointer items-center gap-[10px] rounded-[12px] border p-[14px] ${
                        paymentMethod === "COD"
                          ? "border-[#00cbd5] bg-[#dffafb]/30"
                          : "border-[#ebedf2]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "COD"}
                        onChange={() => setPaymentMethod("COD")}
                      />
                      <div>
                        <strong className="block text-[14px] font-bold">
                          Cash on Delivery (COD)
                        </strong>
                        <span className="text-[12px] text-[#666666]">
                          Pay cash upon package arrival
                        </span>
                      </div>
                    </label>
                  </div>
                </section>
              </div>

              {/* Right 5 columns: Order Summary & Voucher */}
              <div className="col-span-5 max-[860px]:col-span-1">
                <section className="rounded-[16px] border border-[#ebedf2] bg-[#fafbfc] p-[20px]">
                  <h2 className="m-0 text-[18px] font-extrabold text-black">
                    Order Summary ({checkoutItems.length})
                  </h2>

                  <div className="mt-[14px] space-y-[10px]">
                    {checkoutItems.map((item) => (
                      <div
                        key={item.skuId}
                        className="flex items-center gap-[10px] rounded-[10px] border border-[#ebedf2] bg-white p-[10px]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.thumbnailUrl}
                          alt={item.productName}
                          className="h-[52px] w-[52px] shrink-0 rounded-[8px] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="m-0 truncate text-[13px] font-bold text-black">
                            {item.productName}
                          </p>
                          {item.skuLabel && (
                            <span className="block text-[11px] text-[#666666]">
                              {item.skuLabel}
                            </span>
                          )}
                          <span className="text-[12px] text-[#666666]">
                            Qty: {item.quantity} ×{" "}
                            {formatUsdCents(item.unitPriceCents)}
                          </span>
                        </div>
                        <strong className="text-[13px] font-extrabold text-black">
                          {formatUsdCents(item.unitPriceCents * item.quantity)}
                        </strong>
                      </div>
                    ))}
                  </div>

                  {/* Voucher Input */}
                  <div className="mt-[16px] border-t border-[#ebedf2] pt-[14px]">
                    <label className="block text-[12px] font-extrabold text-[#555555]">
                      Promo Voucher
                    </label>
                    <div className="mt-[6px] flex gap-[8px]">
                      <input
                        type="text"
                        value={voucherInput}
                        onChange={(e) => setVoucherInput(e.target.value)}
                        placeholder="Enter voucher code"
                        className="h-[38px] flex-1 rounded-[10px] border border-[#dce0e8] bg-white px-[12px] text-[13px] outline-none focus:border-[#00cbd5]"
                      />
                      <button
                        type="button"
                        disabled={previewLoading}
                        onClick={handleApplyVoucher}
                        className="h-[38px] rounded-[10px] bg-black px-[16px] text-[12px] font-bold text-white hover:bg-[#00cbd5] disabled:opacity-50"
                      >
                        Apply
                      </button>
                    </div>
                    {preview?.message && (
                      <p
                        className={`mb-0 mt-[6px] text-[12px] font-bold ${
                          preview.voucherApplied
                            ? "text-[#008d94]"
                            : "text-[#c62828]"
                        }`}
                      >
                        {preview.message}
                      </p>
                    )}
                    {publicVouchers.length > 0 && (
                      <div className="mt-[8px] flex flex-wrap gap-[6px]">
                        {publicVouchers.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setVoucherInput(v.code);
                              setAppliedVoucherCode(v.code);
                            }}
                            className="rounded-full border border-[#00cbd5]/50 bg-white px-[10px] py-[2px] text-[11px] font-bold text-[#008289] hover:bg-[#dffafb]"
                          >
                            {v.code}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Totals */}
                  <div className="mt-[16px] space-y-[8px] border-t border-[#ebedf2] pt-[14px] text-[13px]">
                    <div className="flex justify-between text-[#555555]">
                      <span>Subtotal</span>
                      <span className="font-bold text-black">
                        {formatUsdCents(subtotalCents)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#555555]">
                      <span>Voucher Discount</span>
                      <span className="font-bold text-[#008d94]">
                        -{formatUsdCents(discountCents)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#555555]">
                      <span>Shipping Fee</span>
                      <span className="font-bold text-black">
                        {shippingCents === 0
                          ? "FREE"
                          : formatUsdCents(shippingCents)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#ebedf2] pt-[10px] text-[16px]">
                      <strong className="font-extrabold text-black">Total</strong>
                      <strong className="text-[20px] font-extrabold text-black">
                        {formatUsdCents(totalCents)}
                      </strong>
                    </div>
                    {paymentMethod === "WALLET_JELLY" && (
                      <div className="flex justify-between text-[12px] text-[#008d94]">
                        <span>Jelly Equivalent</span>
                        <strong>{requiredJelly} J</strong>
                      </div>
                    )}
                  </div>

                  {formError && (
                    <div className="mt-[12px] rounded-[10px] bg-[#ffebee] p-[10px] text-[12px] font-bold text-[#c62828]">
                      {formError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={placingOrder || insufficientJelly}
                    className="mt-[16px] h-[46px] w-full rounded-full bg-[#00cbd5] text-[15px] font-extrabold text-white hover:bg-[#00b8c1] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {placingOrder ? "Placing Order..." : "Place Order"}
                  </button>
                </section>
              </div>
            </form>
          )}
        </main>

        <WeverseFooter onOpenCookieSettings={openCookieModal} />
      </div>
    </div>
  );
}
