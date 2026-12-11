"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { postApi } from "@/lib/api";
import {
  formatUsdCents,
  paymentApi,
  shopOrderApi,
  type OrderDto,
  type OrderItemDto,
} from "@/lib/shopApi";
import {
  DmMessageIcon,
  MenuIcon,
  WeverseMarkSquareIcon,
} from "./icons";
import { NotificationBellButton } from "./NotificationBellButton";
import { SearchCommunitiesDrawer } from "./SearchCommunitiesDrawer";
import { useWeverseApp } from "./WeverseAppProvider";
import { WeverseFooter } from "./WeverseFooter";
import { WeverseGlobalMenuDrawer } from "./WeverseGlobalMenuDrawer";

interface OrderDetailClientProps {
  orderId: number;
}

function formatDate(iso?: string | null): string {
  if (!iso) return "-";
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

export function OrderDetailClient({ orderId }: OrderDetailClientProps) {
  const {
    user,
    authHydrated,
    refreshWallet,
    openLoginModal,
    openDmHome,
    openCookieModal,
    showToast,
  } = useWeverseApp();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [order, setOrder] = useState<OrderDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelBox, setShowCancelBox] = useState(false);
  const [stripeEnabled, setStripeEnabled] = useState(false);

  // Review Modal state
  const [reviewItem, setReviewItem] = useState<OrderItemDto | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewContent, setReviewContent] = useState("");
  const [reviewImages, setReviewImages] = useState<string[]>([]);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!authHydrated) return;
    if (!user) {
      setLoading(false);
      return;
    }
    if (!Number.isFinite(orderId) || orderId <= 0) {
      setErrorMsg("Invalid order ID.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const dto = await shopOrderApi.getMyOrderDetail(orderId);
      setOrder(dto);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not load order details."
      );
    } finally {
      setLoading(false);
    }
  }, [authHydrated, user, orderId]);

  useEffect(() => {
    let active = true;
    paymentApi
      .getConfig()
      .then((cfg) => {
        if (active) setStripeEnabled(Boolean(cfg?.stripeEnabled));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authHydrated || !user || !Number.isFinite(orderId) || orderId <= 0) {
      void loadOrder();
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const payState = params.get("payment");
    const sessionId = params.get("session_id");

    if (payState === "success" && sessionId) {
      let active = true;
      setActionBusy(true);
      paymentApi
        .verifyStripeSession(sessionId)
        .then(async (res) => {
          if (!active) return;
          if (res.completed) {
            showToast("Stripe payment verified and completed!");
          } else {
            showToast(`Stripe status: ${res.stripePaymentStatus}`);
          }
          await Promise.all([loadOrder(), refreshWallet()]);
        })
        .catch((err) => {
          if (!active) return;
          showToast(
            err instanceof Error
              ? err.message
              : "Could not verify Stripe payment yet."
          );
          void loadOrder();
        })
        .finally(() => {
          if (active) setActionBusy(false);
          window.history.replaceState({}, "", window.location.pathname);
        });
      return () => {
        active = false;
      };
    }

    if (payState === "cancelled") {
      showToast("Stripe checkout was cancelled. You can retry payment anytime.");
      window.history.replaceState({}, "", window.location.pathname);
    }

    void loadOrder();
  }, [authHydrated, user, orderId, loadOrder, refreshWallet, showToast]);

  const handlePay = async (method: "WALLET_JELLY" | "SANDBOX_CARD") => {
    if (!order) return;
    setActionBusy(true);
    try {
      const updated = await shopOrderApi.payOrder(order.id, method);
      setOrder(updated);
      await refreshWallet();
      showToast("Payment completed!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setActionBusy(false);
    }
  };

  const handleStripeCheckout = async () => {
    if (!order) return;
    setActionBusy(true);
    try {
      const session = await paymentApi.createOrderStripeSession(order.id);
      if (!session.checkoutUrl) {
        throw new Error("Missing Stripe checkout URL");
      }
      window.location.assign(session.checkoutUrl);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to start Stripe Checkout"
      );
      setActionBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    setActionBusy(true);
    try {
      const updated = await shopOrderApi.cancelOrder(
        order.id,
        cancelReason.trim() || "Cancelled by customer"
      );
      setOrder(updated);
      setShowCancelBox(false);
      await refreshWallet();
      showToast("Order cancelled.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not cancel order");
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmDelivery = async () => {
    if (!order) return;
    setActionBusy(true);
    try {
      const updated = await shopOrderApi.confirmDelivery(order.id);
      setOrder(updated);
      showToast("Delivery confirmed. Thank you!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not confirm delivery"
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleUploadReviewPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const uploaded = await postApi.uploadMedia(file);
      if (uploaded.mediaUrl) {
        setReviewImages((prev) => [...prev, uploaded.mediaUrl].slice(0, 5));
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to upload review image"
      );
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !reviewItem) return;
    setSubmittingReview(true);
    try {
      await shopOrderApi.createReview(order.id, reviewItem.id, {
        rating: reviewRating,
        content: reviewContent.trim() || undefined,
        images: reviewImages,
      });
      showToast("Review submitted! Thank you.");
      setReviewItem(null);
      setReviewRating(5);
      setReviewContent("");
      setReviewImages([]);
      await loadOrder();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to submit review"
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const canPay = order?.status === "PENDING_PAYMENT";
  const canCancel =
    order?.status === "PENDING_PAYMENT" ||
    order?.status === "PAID" ||
    order?.status === "CONFIRMED";
  const canConfirmDelivery = order?.status === "DELIVERED";
  const canReview =
    order?.status === "DELIVERED" || order?.status === "COMPLETED";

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
            Order Detail
          </strong>
        </div>

        <div className="flex items-center gap-[6px]">
          <Link
            href="/profile?tab=orders"
            className="inline-flex h-[36px] items-center rounded-full border border-black/10 px-[12px] text-[12px] font-bold text-black no-underline hover:bg-[#f7f8fa]"
          >
            All Orders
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
          {loading ? (
            <div className="h-[340px] animate-pulse rounded-[16px] bg-[#f7f8fa]" />
          ) : !user ? (
            <div className="rounded-[16px] border border-[#ebedf2] bg-[#f7f8fa] p-[40px] text-center">
              <p className="m-0 text-[15px] font-bold">
                Sign in to view your order details.
              </p>
              <button
                type="button"
                onClick={() => openLoginModal()}
                className="mt-[14px] h-[40px] rounded-full bg-[#00cbd5] px-[20px] text-[13px] font-extrabold text-white"
              >
                Sign In
              </button>
            </div>
          ) : errorMsg || !order ? (
            <div className="rounded-[16px] border border-[#ebedf2] bg-[#f7f8fa] p-[40px] text-center">
              <p className="m-0 text-[15px] font-bold text-[#c62828]">
                {errorMsg || "Order not found."}
              </p>
              <Link
                href="/shop"
                className="mt-[14px] inline-flex h-[38px] items-center rounded-full bg-black px-[18px] text-[13px] font-bold text-white no-underline"
              >
                Back to Shop
              </Link>
            </div>
          ) : (
            <div className="space-y-[20px]">
              {/* Order Header Card */}
              <section className="rounded-[16px] border border-[#ebedf2] bg-[#fafbfc] p-[20px]">
                <div className="flex flex-wrap items-center justify-between gap-[12px]">
                  <div>
                    <span className="text-[12px] font-bold text-[#777777]">
                      Order Code
                    </span>
                    <h1 className="m-0 text-[22px] font-extrabold text-black">
                      {order.orderCode}
                    </h1>
                  </div>
                  <div className="flex flex-wrap items-center gap-[8px]">
                    <span className="rounded-full bg-[#dffafb] px-[12px] py-[4px] text-[12px] font-extrabold text-[#008289]">
                      {order.status}
                    </span>
                    <span className="rounded-full bg-[#f3f5f8] px-[12px] py-[4px] text-[12px] font-bold text-[#444444]">
                      {order.paymentMethod} · {order.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="mt-[14px] grid grid-cols-3 gap-[12px] text-[12px] text-[#555555] max-[673px]:grid-cols-1">
                  <div>
                    <strong className="block text-black">Placed At</strong>
                    {formatDate(order.createdAt)}
                  </div>
                  <div>
                    <strong className="block text-black">Tracking Number</strong>
                    {order.trackingNumber || "Pending shipment"}
                  </div>
                  <div>
                    <strong className="block text-black">Recipient</strong>
                    {order.recipientName} ({order.recipientPhone})
                  </div>
                </div>
                <p className="mb-0 mt-[10px] text-[12px] text-[#555555]">
                  <strong className="text-black">Shipping Address:</strong>{" "}
                  {order.shippingAddress}
                </p>
                {order.cancelReason && (
                  <p className="mb-0 mt-[6px] text-[12px] font-bold text-[#c62828]">
                    Cancel Reason: {order.cancelReason}
                  </p>
                )}

                {/* Order Actions */}
                <div className="mt-[16px] flex flex-wrap gap-[10px]">
                  {canPay && (
                    <>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void handlePay("WALLET_JELLY")}
                        className="h-[38px] rounded-full bg-[#00cbd5] px-[18px] text-[13px] font-extrabold text-white hover:bg-[#00b8c1] disabled:opacity-50"
                      >
                        Pay with Jelly Wallet
                      </button>
                      {stripeEnabled && (
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleStripeCheckout()}
                          className="h-[38px] rounded-full bg-[#635bff] px-[18px] text-[13px] font-extrabold text-white hover:bg-[#5147e5] disabled:opacity-50"
                        >
                          Pay with Stripe Card
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void handlePay("SANDBOX_CARD")}
                        className="h-[38px] rounded-full bg-black px-[18px] text-[13px] font-bold text-white hover:bg-[#333333] disabled:opacity-50"
                      >
                        Pay with Sandbox Card
                      </button>
                    </>
                  )}
                  {canConfirmDelivery && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleConfirmDelivery()}
                      className="h-[38px] rounded-full bg-[#2e7d32] px-[18px] text-[13px] font-extrabold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      Confirm Delivery Received
                    </button>
                  )}
                  {canCancel && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => setShowCancelBox((v) => !v)}
                      className="h-[38px] rounded-full border border-[#c62828]/40 bg-white px-[16px] text-[13px] font-bold text-[#c62828] hover:bg-[#ffebee]"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>

                {showCancelBox && canCancel && (
                  <div className="mt-[12px] flex flex-wrap gap-[8px]">
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Reason for cancellation (optional)"
                      className="h-[36px] flex-1 rounded-[10px] border border-[#dce0e8] bg-white px-[12px] text-[13px]"
                    />
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleCancel()}
                      className="h-[36px] rounded-[10px] bg-[#c62828] px-[16px] text-[12px] font-bold text-white"
                    >
                      Confirm Cancel
                    </button>
                  </div>
                )}
              </section>

              {/* Items List */}
              <section className="rounded-[16px] border border-[#ebedf2] p-[20px]">
                <h2 className="m-0 text-[17px] font-extrabold text-black">
                  Order Items ({order.items.length})
                </h2>
                <div className="mt-[14px] space-y-[12px]">
                  {order.items.map((item) => {
                    const attrText = item.skuAttributesSnapshot
                      ? Object.values(item.skuAttributesSnapshot).join(" / ")
                      : "";
                    return (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-[12px] rounded-[12px] border border-[#ebedf2] p-[12px]"
                      >
                        <div className="flex items-center gap-[12px]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              item.thumbnailUrl ||
                              "/sites/weverse/hero/slide-15.webp"
                            }
                            alt={item.productName}
                            className="h-[64px] w-[64px] rounded-[10px] object-cover"
                          />
                          <div>
                            <strong className="block text-[14px] font-bold text-black">
                              {item.productName}
                            </strong>
                            <span className="block text-[12px] text-[#666666]">
                              {attrText ? `${attrText} · ` : ""}
                              SKU: {item.skuCode || "-"}
                            </span>
                            <span className="text-[12px] text-[#666666]">
                              {formatUsdCents(item.unitPrice)} × {item.quantity} ={" "}
                              <strong className="text-black">
                                {formatUsdCents(item.subtotal)}
                              </strong>
                            </span>
                          </div>
                        </div>

                        {canReview && (
                          <div>
                            {item.reviewed ? (
                              <span className="rounded-full bg-[#e8f5e9] px-[12px] py-[5px] text-[12px] font-bold text-[#2e7d32]">
                                Reviewed ✓
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setReviewItem(item)}
                                className="h-[34px] rounded-full bg-black px-[14px] text-[12px] font-bold text-white hover:bg-[#00cbd5]"
                              >
                                Write Review
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Price Breakdown */}
                <div className="mt-[18px] space-y-[6px] border-t border-[#ebedf2] pt-[14px] text-[13px]">
                  <div className="flex justify-between text-[#555555]">
                    <span>Subtotal</span>
                    <span>{formatUsdCents(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#555555]">
                    <span>
                      Discount{order.voucherCode ? ` (${order.voucherCode})` : ""}
                    </span>
                    <span className="text-[#008d94]">
                      -{formatUsdCents(order.discountAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#555555]">
                    <span>Shipping Fee</span>
                    <span>{formatUsdCents(order.shippingFee)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#ebedf2] pt-[8px] text-[16px] font-extrabold text-black">
                    <span>Total</span>
                    <span>
                      {formatUsdCents(order.totalAmount)}
                      {order.jellyAmount ? ` (${order.jellyAmount} J)` : ""}
                    </span>
                  </div>
                </div>
              </section>
            </div>
          )}
        </main>

        <WeverseFooter onOpenCookieSettings={openCookieModal} />
      </div>

      {/* Verified Purchase Review Modal */}
      {reviewItem && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/50 p-[16px]"
          onClick={() => !submittingReview && setReviewItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Write Product Review"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-[20px] bg-white p-[24px] shadow-xl"
          >
            <h2 className="m-0 text-[18px] font-extrabold text-black">
              Write Verified Review
            </h2>
            <p className="mb-0 mt-[4px] text-[13px] text-[#666666]">
              {reviewItem.productName}
            </p>

            <form
              onSubmit={(e) => void handleSubmitReview(e)}
              className="mt-[16px] space-y-[14px]"
            >
              <div>
                <label className="block text-[12px] font-bold text-[#555555]">
                  Rating
                </label>
                <div className="mt-[6px] flex gap-[6px]">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className={`h-[36px] w-[44px] rounded-[10px] border text-[14px] font-bold ${
                        reviewRating >= star
                          ? "border-[#f59e0b] bg-[#fff8e1] text-[#d97706]"
                          : "border-[#dce0e8] bg-white text-[#999999]"
                      }`}
                    >
                      {star} ★
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#555555]">
                  Comment
                </label>
                <textarea
                  rows={3}
                  value={reviewContent}
                  onChange={(e) => setReviewContent(e.target.value)}
                  placeholder="Share your thoughts about quality, packaging..."
                  className="mt-[4px] w-full rounded-[10px] border border-[#dce0e8] p-[10px] text-[13px] outline-none focus:border-[#00cbd5]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#555555]">
                  Photos (max 5)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingImg || reviewImages.length >= 5}
                  onChange={(e) => void handleUploadReviewPhoto(e)}
                  className="mt-[6px] text-[12px]"
                />
                {reviewImages.length > 0 && (
                  <div className="mt-[8px] flex flex-wrap gap-[8px]">
                    {reviewImages.map((u, idx) => (
                      <div key={u} className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={u}
                          alt="Preview"
                          className="h-[56px] w-[56px] rounded-[8px] object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setReviewImages((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="absolute -right-[6px] -top-[6px] h-[18px] w-[18px] rounded-full bg-black text-[10px] font-bold text-white"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-[8px]">
                <button
                  type="button"
                  disabled={submittingReview}
                  onClick={() => setReviewItem(null)}
                  className="h-[38px] rounded-full border border-[#dce0e8] px-[16px] text-[13px] font-bold text-[#555555]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview || uploadingImg}
                  className="h-[38px] rounded-full bg-[#00cbd5] px-[20px] text-[13px] font-extrabold text-white hover:bg-[#00b8c1] disabled:opacity-50"
                >
                  {submittingReview ? "Submitting..." : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
