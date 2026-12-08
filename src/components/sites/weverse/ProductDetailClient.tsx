"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  formatUsdCents,
  shopCatalogApi,
  type ProductDetailDto,
  type ProductSkuDto,
  type ReviewDto,
} from "@/lib/shopApi";
import {
  DmMessageIcon,
  MenuIcon,
  ShoppingBagIcon,
  WeverseMarkSquareIcon,
} from "./icons";
import { NotificationBellButton } from "./NotificationBellButton";
import { SearchCommunitiesDrawer } from "./SearchCommunitiesDrawer";
import { useWeverseApp } from "./WeverseAppProvider";
import { WeverseFooter } from "./WeverseFooter";
import { WeverseGlobalMenuDrawer } from "./WeverseGlobalMenuDrawer";

interface ProductDetailClientProps {
  slug: string;
}

export function ProductDetailClient({ slug }: ProductDetailClientProps) {
  const router = useRouter();
  const {
    user,
    cart,
    joinedSlugs,
    addSkuToCart,
    openLoginModal,
    openDmHome,
    openCookieModal,
    showToast,
  } = useWeverseApp();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [product, setProduct] = useState<ProductDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState<string | null>(null);

  const [selectedAttrs, setSelectedAttrs] = useState<Record<string, string>>(
    {}
  );
  const [activeImage, setActiveImage] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [submittingBag, setSubmittingBag] = useState(false);

  const [reviews, setReviews] = useState<ReviewDto[]>([]);
  const [reviewRatingFilter, setReviewRatingFilter] = useState<number | null>(
    null
  );
  const [reviewPage, setReviewPage] = useState(0);
  const [reviewTotalPages, setReviewTotalPages] = useState(0);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFoundErr(null);
    (async () => {
      try {
        const detail = await shopCatalogApi.getProductDetail(slug);
        if (!active) return;
        setProduct(detail);
        const firstImg =
          detail.thumbnailUrl ||
          detail.galleryUrls?.[0] ||
          "/sites/weverse/hero/slide-15.webp";
        setActiveImage(firstImg);

        const activeSkus = (detail.skus ?? []).filter(
          (s) => s.isActive !== false
        );
        const firstAvail =
          activeSkus.find((s) => s.stock > 0) ?? activeSkus[0] ?? null;
        if (firstAvail?.attributeCombination) {
          setSelectedAttrs({ ...firstAvail.attributeCombination });
          if (firstAvail.imageUrl) {
            setActiveImage(firstAvail.imageUrl);
          }
        }
      } catch (err) {
        if (!active) return;
        setNotFoundErr(
          err instanceof Error ? err.message : "Product not found."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  const loadReviews = useCallback(async () => {
    if (!product?.id) return;
    setReviewsLoading(true);
    try {
      const res = await shopCatalogApi.listProductReviews(product.id, {
        rating: reviewRatingFilter ?? undefined,
        page: reviewPage,
        size: 8,
      });
      setReviews(res.items ?? res.content ?? []);
      setReviewTotalPages(res.totalPages ?? 0);
    } catch {
      // Keep current reviews state
    } finally {
      setReviewsLoading(false);
    }
  }, [product?.id, reviewRatingFilter, reviewPage]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const selectedSku: ProductSkuDto | null = useMemo(() => {
    if (!product?.skus?.length) return null;
    const activeSkus = product.skus.filter((s) => s.isActive !== false);
    if (activeSkus.length === 0) return null;
    const exact = activeSkus.find((sku) => {
      const combo = sku.attributeCombination || {};
      return Object.entries(selectedAttrs).every(
        ([k, v]) => combo[k] === v
      );
    });
    return exact ?? activeSkus[0];
  }, [product, selectedAttrs]);

  const gallery = useMemo(() => {
    if (!product) return [];
    const urls = new Set<string>();
    if (product.thumbnailUrl) urls.add(product.thumbnailUrl);
    for (const u of product.galleryUrls ?? []) {
      if (u) urls.add(u);
    }
    for (const s of product.skus ?? []) {
      if (s.imageUrl) urls.add(s.imageUrl);
    }
    return Array.from(urls);
  }, [product]);

  const maxAllowedQty = useMemo(() => {
    if (!product || !selectedSku) return 1;
    const cap = product.maxPerOrder ?? 10;
    return Math.max(1, Math.min(selectedSku.stock, cap));
  }, [product, selectedSku]);

  useEffect(() => {
    setQuantity((q) => Math.max(1, Math.min(q, maxAllowedQty)));
  }, [maxAllowedQty]);

  const handleSelectOption = (optionName: string, value: string, img?: string | null) => {
    const next = { ...selectedAttrs, [optionName]: value };
    setSelectedAttrs(next);
    const matched = product?.skus.find((sku) => {
      if (sku.isActive === false) return false;
      const combo = sku.attributeCombination || {};
      return Object.entries(next).every(([k, v]) => combo[k] === v);
    });
    if (matched?.imageUrl) {
      setActiveImage(matched.imageUrl);
    } else if (img) {
      setActiveImage(img);
    }
  };

  const isMembershipBlocked =
    product?.saleType === "MEMBERSHIP_ONLY" &&
    Boolean(product.fandomSlug) &&
    !joinedSlugs.includes(product.fandomSlug as string);

  const handleAddToBag = async () => {
    if (!product || !selectedSku || selectedSku.stock <= 0) return;
    if (isMembershipBlocked) {
      showToast(
        `Please join the ${product.fandomName || "artist"} community first to purchase this membership-only item.`
      );
      return;
    }
    setSubmittingBag(true);
    try {
      await addSkuToCart(selectedSku.id, quantity, {
        id: `sku-${selectedSku.id}`,
        skuId: selectedSku.id,
        productSlug: product.slug,
        skuLabel: Object.values(selectedSku.attributeCombination || {}).join(" / "),
        name: product.name,
        artistName: product.fandomName || "IllitOne Shop",
        priceUsd: Number((selectedSku.price / 100).toFixed(2)),
        image:
          selectedSku.imageUrl ||
          product.thumbnailUrl ||
          "/sites/weverse/hero/slide-15.webp",
      });
    } finally {
      setSubmittingBag(false);
    }
  };

  const handleBuyNow = () => {
    if (!product || !selectedSku || selectedSku.stock <= 0) return;
    if (isMembershipBlocked) {
      showToast(
        `Join the ${product.fandomName || "artist"} community first to buy this item.`
      );
      return;
    }
    const targetUrl = `/shop/checkout?buyNowSkuId=${selectedSku.id}&qty=${quantity}`;
    if (!user) {
      openLoginModal(() => {
        router.push(targetUrl);
      });
      return;
    }
    router.push(targetUrl);
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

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
          <Link
            href="/shop"
            className="text-[18px] font-extrabold text-black no-underline hover:text-[#009ba3]"
          >
            IllitOne Shop
          </Link>
        </div>

        <div className="flex items-center gap-[6px]">
          <Link
            href="/shop"
            className="inline-flex h-[36px] items-center gap-[6px] rounded-full border border-black/10 bg-white px-[14px] text-[13px] font-bold text-black no-underline hover:bg-[#f7f8fa]"
          >
            <ShoppingBagIcon className="h-[16px] w-[16px]" />
            <span>Bag ({cartCount})</span>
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
        <main className="mx-auto max-w-[1100px] px-[20px] pb-[64px] pt-[24px] max-[673px]:px-[16px]">
          {loading ? (
            <div className="h-[460px] animate-pulse rounded-[20px] bg-[#f7f8fa]" />
          ) : notFoundErr || !product ? (
            <div className="rounded-[20px] border border-[#ebedf2] bg-[#f7f8fa] p-[48px] text-center">
              <h1 className="m-0 text-[22px] font-extrabold text-black">
                Product Not Found
              </h1>
              <p className="mt-[8px] text-[14px] text-[#666666]">
                {notFoundErr || "This merchandise item may have been removed."}
              </p>
              <Link
                href="/shop"
                className="mt-[16px] inline-flex h-[40px] items-center rounded-full bg-black px-[20px] text-[13px] font-bold text-white no-underline hover:bg-[#00cbd5]"
              >
                Back to IllitOne Shop
              </Link>
            </div>
          ) : (
            <>
              {/* Breadcrumb */}
              <nav className="mb-[18px] flex flex-wrap items-center gap-[6px] text-[12px] font-bold text-[#777777]">
                <Link href="/shop" className="text-[#009ba3] no-underline hover:underline">
                  IllitOne Shop
                </Link>
                <span>/</span>
                {product.fandomName && (
                  <>
                    <Link
                      href={`/shop?artist=${product.fandomSlug || ""}`}
                      className="text-[#555555] no-underline hover:underline"
                    >
                      {product.fandomName}
                    </Link>
                    <span>/</span>
                  </>
                )}
                <span className="truncate text-black">{product.name}</span>
              </nav>

              {/* Main 2-column Detail */}
              <div className="grid grid-cols-2 gap-[32px] max-[860px]:grid-cols-1">
                {/* Gallery */}
                <div>
                  <div className="overflow-hidden rounded-[20px] border border-[#ebedf2] bg-[#f7f8fa]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeImage || "/sites/weverse/hero/slide-15.webp"}
                      alt={product.name}
                      className="aspect-square w-full object-cover"
                    />
                  </div>
                  {gallery.length > 1 && (
                    <div className="mt-[12px] flex flex-wrap gap-[8px]">
                      {gallery.map((url) => (
                        <button
                          key={url}
                          type="button"
                          onClick={() => setActiveImage(url)}
                          className={`h-[64px] w-[64px] overflow-hidden rounded-[10px] border-2 ${
                            activeImage === url
                              ? "border-[#00cbd5]"
                              : "border-[#ebedf2]"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={url}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Product Purchase Panel */}
                <div>
                  <div className="flex flex-wrap gap-[6px]">
                    {product.badges.map((b) => (
                      <span
                        key={b}
                        className="rounded-[4px] bg-[#dffafb] px-[8px] py-[3px] text-[11px] font-extrabold uppercase text-[#008f96]"
                      >
                        {b}
                      </span>
                    ))}
                    <span className="rounded-[4px] bg-[#f3f5f8] px-[8px] py-[3px] text-[11px] font-bold text-[#555555]">
                      {product.saleType}
                    </span>
                  </div>

                  {product.fandomName && (
                    <span className="mt-[10px] block text-[12px] font-extrabold uppercase tracking-wide text-[#009ba3]">
                      {product.fandomName}
                    </span>
                  )}

                  <h1 className="m-0 mt-[4px] text-[26px] font-extrabold leading-[32px] text-black">
                    {product.name}
                  </h1>

                  <div className="mt-[10px] flex flex-wrap items-center gap-[12px] text-[13px] text-[#666666]">
                    <span>
                      ★ {Number(product.avgRating ?? 0).toFixed(1)} (
                      {product.reviewCount ?? 0} reviews)
                    </span>
                    <span>·</span>
                    <span>{product.soldCount ?? 0} sold</span>
                    {product.preorderReleaseAt && (
                      <>
                        <span>·</span>
                        <span>
                          Release:{" "}
                          {new Date(product.preorderReleaseAt).toLocaleDateString(
                            "en-US"
                          )}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="mt-[18px] border-y border-[#ebedf2] py-[16px]">
                    <strong className="text-[30px] font-extrabold text-black">
                      {formatUsdCents(selectedSku?.price ?? product.basePrice)}
                    </strong>
                    {selectedSku && (
                      <p className="mb-0 mt-[4px] text-[12px] text-[#666666]">
                        SKU: <code>{selectedSku.code}</code> ·{" "}
                        {selectedSku.stock > 0 ? (
                          <span className="font-bold text-[#008d94]">
                            In stock ({selectedSku.stock} available)
                          </span>
                        ) : (
                          <span className="font-bold text-[#c62828]">
                            Sold Out
                          </span>
                        )}{" "}
                        · Limit {product.maxPerOrder ?? 10} per order
                      </p>
                    )}
                  </div>

                  {/* Option -> Value Matrix */}
                  {product.options.length > 0 && (
                    <div className="mt-[18px] space-y-[14px]">
                      {product.options.map((opt) => (
                        <div key={opt.id}>
                          <label className="block text-[12px] font-extrabold uppercase text-[#555555]">
                            {opt.name}
                          </label>
                          <div className="mt-[8px] flex flex-wrap gap-[8px]">
                            {opt.values.map((val) => {
                              const active =
                                selectedAttrs[opt.name] === val.value;
                              return (
                                <button
                                  key={val.id}
                                  type="button"
                                  onClick={() =>
                                    handleSelectOption(
                                      opt.name,
                                      val.value,
                                      val.image
                                    )
                                  }
                                  className={`h-[36px] rounded-[10px] border px-[14px] text-[13px] font-bold transition-colors ${
                                    active
                                      ? "border-[#00cbd5] bg-[#dffafb] text-[#007e85]"
                                      : "border-[#dce0e8] bg-white text-black hover:bg-[#f7f8fa]"
                                  }`}
                                >
                                  {val.value}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Membership Gate Notice */}
                  {isMembershipBlocked && product.fandomSlug && (
                    <div className="mt-[16px] rounded-[12px] border border-[#ffecb3] bg-[#fff8e1] p-[12px] text-[13px] text-[#795548]">
                      <strong>Membership Exclusive:</strong> Join the{" "}
                      <Link
                        href={`/${product.fandomSlug}`}
                        className="font-extrabold text-[#008d94] underline"
                      >
                        {product.fandomName} community
                      </Link>{" "}
                      to unlock purchasing this item.
                    </div>
                  )}

                  {/* Quantity & CTA */}
                  <div className="mt-[22px] flex flex-wrap items-center gap-[12px]">
                    <div className="flex h-[44px] items-center rounded-full border border-[#dce0e8] px-[8px]">
                      <button
                        type="button"
                        disabled={!selectedSku || selectedSku.stock <= 0 || quantity <= 1}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="h-[30px] w-[30px] rounded-full text-[16px] font-bold hover:bg-[#f3f5f8] disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="w-[34px] text-center text-[14px] font-extrabold">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={
                          !selectedSku ||
                          selectedSku.stock <= 0 ||
                          quantity >= maxAllowedQty
                        }
                        onClick={() =>
                          setQuantity((q) => Math.min(maxAllowedQty, q + 1))
                        }
                        className="h-[30px] w-[30px] rounded-full text-[16px] font-bold hover:bg-[#f3f5f8] disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={
                        submittingBag ||
                        !selectedSku ||
                        selectedSku.stock <= 0
                      }
                      onClick={() => void handleAddToBag()}
                      className="h-[44px] flex-1 rounded-full border border-black bg-white px-[20px] text-[14px] font-extrabold text-black hover:bg-[#f7f8fa] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {submittingBag ? "Adding..." : "Add to Bag"}
                    </button>

                    <button
                      type="button"
                      disabled={!selectedSku || selectedSku.stock <= 0}
                      onClick={handleBuyNow}
                      className="h-[44px] flex-1 rounded-full bg-[#00cbd5] px-[20px] text-[14px] font-extrabold text-white hover:bg-[#00b8c1] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {selectedSku && selectedSku.stock > 0
                        ? "Buy Now"
                        : "Sold Out"}
                    </button>
                  </div>

                  {/* Description */}
                  {product.description && (
                    <div className="mt-[24px] rounded-[14px] border border-[#ebedf2] bg-[#fafbfc] p-[16px]">
                      <h2 className="m-0 text-[13px] font-extrabold uppercase text-[#555555]">
                        Product Details
                      </h2>
                      <p className="mb-0 mt-[8px] whitespace-pre-line text-[13px] leading-[20px] text-[#333333]">
                        {product.description}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Verified Purchase Reviews */}
              <section className="mt-[48px] border-t border-[#ebedf2] pt-[28px]">
                <div className="flex flex-wrap items-center justify-between gap-[12px]">
                  <h2 className="m-0 text-[20px] font-extrabold text-black">
                    Verified Customer Reviews ({product.reviewCount ?? 0})
                  </h2>
                  <div className="flex flex-wrap gap-[6px]">
                    <button
                      type="button"
                      onClick={() => {
                        setReviewRatingFilter(null);
                        setReviewPage(0);
                      }}
                      className={`h-[30px] rounded-full px-[12px] text-[12px] font-bold ${
                        reviewRatingFilter === null
                          ? "bg-black text-white"
                          : "bg-[#f3f5f8] text-[#555555]"
                      }`}
                    >
                      All
                    </button>
                    {[5, 4, 3, 2, 1].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => {
                          setReviewRatingFilter(star);
                          setReviewPage(0);
                        }}
                        className={`h-[30px] rounded-full px-[12px] text-[12px] font-bold ${
                          reviewRatingFilter === star
                            ? "bg-black text-white"
                            : "bg-[#f3f5f8] text-[#555555]"
                        }`}
                      >
                        {star} ★
                      </button>
                    ))}
                  </div>
                </div>

                {reviewsLoading ? (
                  <p className="mt-[18px] text-[13px] text-[#8e8e8e]">
                    Loading reviews...
                  </p>
                ) : reviews.length === 0 ? (
                  <div className="mt-[18px] rounded-[14px] border border-[#ebedf2] bg-[#fafbfc] p-[28px] text-center text-[13px] text-[#8e8e8e]">
                    No verified reviews yet for this product.
                  </div>
                ) : (
                  <div className="mt-[16px] space-y-[12px]">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-[14px] border border-[#ebedf2] bg-white p-[16px]"
                      >
                        <div className="flex items-center justify-between gap-[10px]">
                          <div className="flex items-center gap-[8px]">
                            <strong className="text-[14px] font-bold text-black">
                              {rev.userName || "IllitOne Fan"}
                            </strong>
                            <span className="rounded-full bg-[#e8f5e9] px-[8px] py-[2px] text-[10px] font-extrabold text-[#2e7d32]">
                              Verified Purchase
                            </span>
                          </div>
                          <span className="text-[12px] text-[#8e8e8e]">
                            {rev.createdAt
                              ? new Date(rev.createdAt).toLocaleDateString("en-US")
                              : ""}
                          </span>
                        </div>
                        <div className="mt-[4px] flex items-center gap-[8px]">
                          <span className="text-[13px] font-bold text-[#f59e0b]">
                            {"★".repeat(rev.rating)}
                            {"☆".repeat(Math.max(0, 5 - rev.rating))}
                          </span>
                          {rev.skuAttributesSnapshot &&
                            Object.keys(rev.skuAttributesSnapshot).length > 0 && (
                              <span className="text-[11px] text-[#777777]">
                                Variant:{" "}
                                {Object.values(rev.skuAttributesSnapshot).join(
                                  " / "
                                )}
                              </span>
                            )}
                        </div>
                        {rev.content && (
                          <p className="mb-0 mt-[8px] text-[13px] leading-[19px] text-[#333333]">
                            {rev.content}
                          </p>
                        )}
                        {rev.images && rev.images.length > 0 && (
                          <div className="mt-[10px] flex flex-wrap gap-[8px]">
                            {rev.images.map((imgUrl, idx) => (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                key={`${rev.id}-img-${idx}`}
                                src={imgUrl}
                                alt="Review attachment"
                                className="h-[72px] w-[72px] rounded-[8px] border border-[#ebedf2] object-cover"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {reviewTotalPages > 1 && (
                  <div className="mt-[16px] flex justify-center gap-[8px]">
                    <button
                      type="button"
                      disabled={reviewPage === 0}
                      onClick={() => setReviewPage((p) => Math.max(0, p - 1))}
                      className="h-[32px] rounded-full border border-[#dce0e8] px-[14px] text-[12px] font-bold disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={reviewPage + 1 >= reviewTotalPages}
                      onClick={() => setReviewPage((p) => p + 1)}
                      className="h-[32px] rounded-full border border-[#dce0e8] px-[14px] text-[12px] font-bold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </section>
            </>
          )}
        </main>

        <WeverseFooter onOpenCookieSettings={openCookieModal} />
      </div>
    </div>
  );
}
