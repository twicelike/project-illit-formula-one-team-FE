"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  formatUsdCents,
  shopCatalogApi,
  type CategoryDto,
  type ProductSummaryDto,
  type VoucherDto,
} from "@/lib/shopApi";
import {
  CloseIcon,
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

const ARTIST_FILTERS = [
  { key: "all", label: "All Artists" },
  { key: "illit", label: "ILLIT" },
  { key: "seventeen", label: "SEVENTEEN" },
  { key: "bts", label: "BTS" },
  { key: "enhypen", label: "ENHYPEN" },
  { key: "boynextdoor", label: "BOYNEXTDOOR" },
  { key: "akmu", label: "AKMU" },
  { key: "katseye", label: "KATSEYE" },
  { key: "le-sserafim", label: "LE SSERAFIM" },
];

const FREE_SHIPPING_CENTS = 8000;

export function ShopPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialArtist = searchParams.get("artist");
  const initialPromo = searchParams.get("promo");

  const {
    user,
    cart,
    addSkuToCart,
    setCartItemQuantity,
    removeCartItem,
    clearCart,
    openLoginModal,
    openDmHome,
    openCookieModal,
    showToast,
  } = useWeverseApp();

  const [selectedArtist, setSelectedArtist] = useState<string>(
    initialArtist?.toLowerCase() ?? "all"
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null
  );
  const [saleType, setSaleType] = useState<string>(
    initialPromo === "black-friday" ? "LIMITED" : ""
  );
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<string>("newest");
  const [page, setPage] = useState(0);

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [products, setProducts] = useState<ProductSummaryDto[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [vouchers, setVouchers] = useState<VoucherDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<number | null>(null);

  const [bagOpen, setBagOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Debounce search query
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(0);
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  // Load categories & public vouchers once
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [cats, vchs] = await Promise.all([
          shopCatalogApi.listCategories(),
          shopCatalogApi.listPublicVouchers(),
        ]);
        if (!active) return;
        setCategories(cats ?? []);
        setVouchers(vchs ?? []);
      } catch {
        // Non-blocking fallback
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await shopCatalogApi.listProducts({
        fandomSlug: selectedArtist !== "all" ? selectedArtist : undefined,
        categoryId: selectedCategoryId ?? undefined,
        saleType: saleType || undefined,
        q: debouncedQuery || undefined,
        inStock: inStockOnly ? true : undefined,
        sort,
        page,
        size: 20,
      });
      setProducts(res.items ?? res.content ?? []);
      setTotalElements(res.totalElements ?? 0);
      setTotalPages(res.totalPages ?? 0);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load IllitOne Shop catalog"
      );
    } finally {
      setLoading(false);
    }
  }, [
    selectedArtist,
    selectedCategoryId,
    saleType,
    debouncedQuery,
    inStockOnly,
    sort,
    page,
    showToast,
  ]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );
  const subtotalCents = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + Math.round(item.priceUsd * 100) * item.quantity,
        0
      ),
    [cart]
  );

  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_CENTS - subtotalCents
  );

  const handleQuickAdd = async (item: ProductSummaryDto) => {
    if (!item.defaultSkuId) {
      router.push(`/shop/${item.slug}`);
      return;
    }
    setAddingId(item.id);
    try {
      await addSkuToCart(item.defaultSkuId, 1, {
        id: `sku-${item.defaultSkuId}`,
        skuId: item.defaultSkuId,
        productSlug: item.slug,
        name: item.name,
        artistName: item.fandomName || "IllitOne Shop",
        priceUsd: Number((item.basePrice / 100).toFixed(2)),
        image: item.thumbnailUrl || "/sites/weverse/hero/slide-15.webp",
      });
    } finally {
      setAddingId(null);
    }
  };

  const handleProceedCheckout = () => {
    if (cart.length === 0) return;
    if (!user) {
      setBagOpen(false);
      openLoginModal(() => {
        router.push("/shop/checkout");
      });
      return;
    }
    setBagOpen(false);
    router.push("/shop/checkout");
  };

  const handleCopyVoucher = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(code);
    }
    showToast(`Copied voucher code: ${code}`);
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
            IllitOne Shop
          </strong>
        </div>

        <div className="flex items-center gap-[6px]">
          {user && (
            <Link
              href="/profile?tab=orders"
              className="hidden h-[36px] items-center rounded-full border border-black/10 bg-white px-[12px] text-[12px] font-bold text-black no-underline hover:bg-[#f7f8fa] sm:inline-flex"
            >
              My Orders
            </Link>
          )}
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            aria-label="Open shopping bag"
            className="relative flex h-[40px] items-center gap-[6px] rounded-full border border-black/10 bg-white px-[14px] text-[13px] font-bold text-black hover:bg-[#f7f8fa]"
          >
            <ShoppingBagIcon className="h-[18px] w-[18px]" />
            <span>Bag</span>
            {cartCount > 0 && (
              <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#00cbd5] px-[5px] text-[11px] font-extrabold text-white">
                {cartCount}
              </span>
            )}
          </button>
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
        <main className="mx-auto max-w-[1180px] px-[20px] pb-[64px] pt-[24px] max-[673px]:px-[16px]">
          {/* Hero Shop Strip */}
          <section className="relative overflow-hidden rounded-[20px] bg-gradient-to-r from-[#021329] via-[#0d2747] to-[#009ba3] p-[28px] text-white">
            <div className="max-w-[660px]">
              <span className="inline-block rounded-full bg-[#00cbd5] px-[10px] py-[3px] text-[11px] font-extrabold tracking-wide text-black">
                OFFICIAL MERCHANDISE
              </span>
              <h1 className="m-0 mt-[10px] text-[28px] font-extrabold leading-[34px] max-[673px]:text-[22px]">
                IllitOne Shop Global Store
              </h1>
              <p className="mb-0 mt-[6px] text-[14px] text-white/85">
                Official artist albums, light sticks, limited tour apparel, and
                Season&apos;s Greetings. Free shipping on orders over $80.00.
              </p>
            </div>
          </section>

          {/* Active Vouchers Strip */}
          {vouchers.length > 0 && (
            <section className="mt-[16px] flex flex-wrap items-center gap-[8px] rounded-[14px] border border-[#00cbd5]/30 bg-[#dffafb]/30 px-[16px] py-[10px]">
              <span className="text-[12px] font-extrabold uppercase tracking-wide text-[#008d94]">
                Active Vouchers:
              </span>
              {vouchers.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleCopyVoucher(v.code)}
                  title={v.description || "Click to copy voucher code"}
                  className="inline-flex items-center gap-[6px] rounded-full border border-[#00cbd5]/50 bg-white px-[12px] py-[4px] text-[12px] font-bold text-[#007e85] hover:bg-[#dffafb]"
                >
                  <span>{v.code}</span>
                  <span className="text-[#555555]">
                    (
                    {v.discountType === "PERCENT"
                      ? `${v.discountValue}% OFF`
                      : `${formatUsdCents(v.discountValue)} OFF`}
                    )
                  </span>
                </button>
              ))}
            </section>
          )}

          {/* Artist Filter Pills */}
          <div className="mt-[20px] flex flex-wrap gap-[8px]">
            {ARTIST_FILTERS.map((opt) => {
              const active = selectedArtist === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setSelectedArtist(opt.key);
                    setPage(0);
                  }}
                  className={`h-[34px] rounded-full px-[15px] text-[13px] font-bold transition-colors ${
                    active
                      ? "bg-black text-white"
                      : "bg-[#f3f5f8] text-[#555555] hover:bg-[#e5e8ee]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Category Filter Pills + Search/Sort Toolbar */}
          <div className="mt-[12px] flex flex-wrap items-center justify-between gap-[12px] border-b border-[#ebedf2] pb-[16px]">
            <div className="flex flex-wrap gap-[6px]">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId(null);
                  setPage(0);
                }}
                className={`h-[30px] rounded-full border px-[12px] text-[12px] font-bold ${
                  selectedCategoryId === null
                    ? "border-[#00cbd5] bg-[#dffafb] text-[#008289]"
                    : "border-[#ebedf2] bg-white text-[#666666] hover:bg-[#f7f8fa]"
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => {
                const active = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId(cat.id);
                      setPage(0);
                    }}
                    className={`h-[30px] rounded-full border px-[12px] text-[12px] font-bold ${
                      active
                        ? "border-[#00cbd5] bg-[#dffafb] text-[#008289]"
                        : "border-[#ebedf2] bg-white text-[#666666] hover:bg-[#f7f8fa]"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-[8px]">
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search merch..."
                aria-label="Search shop products"
                className="h-[34px] w-[190px] rounded-full border border-[#dce0e8] px-[14px] text-[13px] outline-none focus:border-[#00cbd5]"
              />
              <select
                aria-label="Filter by sale type"
                value={saleType}
                onChange={(e) => {
                  setSaleType(e.target.value);
                  setPage(0);
                }}
                className="h-[34px] rounded-full border border-[#dce0e8] bg-white px-[12px] text-[12px] font-bold text-[#333333] outline-none"
              >
                <option value="">All Sale Types</option>
                <option value="STANDARD">Standard</option>
                <option value="PRE_ORDER">Pre-order</option>
                <option value="LIMITED">Limited</option>
                <option value="MEMBERSHIP_ONLY">Membership Only</option>
              </select>
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(0);
                }}
                className="h-[34px] rounded-full border border-[#dce0e8] bg-white px-[12px] text-[12px] font-bold text-[#333333] outline-none"
              >
                <option value="newest">Newest</option>
                <option value="best_selling">Best Selling</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
              <label className="inline-flex cursor-pointer items-center gap-[6px] rounded-full border border-[#dce0e8] px-[12px] py-[6px] text-[12px] font-bold text-[#333333]">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setPage(0);
                  }}
                />
                <span>In Stock Only</span>
              </label>
            </div>
          </div>

          {/* Product Count */}
          <div className="mt-[14px] flex items-center justify-between text-[13px] text-[#666666]">
            <span>
              {loading
                ? "Loading catalog..."
                : `Showing ${products.length} of ${totalElements} products`}
            </span>
            {totalPages > 1 && (
              <span>
                Page {page + 1} / {totalPages}
              </span>
            )}
          </div>

          {/* Product Grid */}
          {loading ? (
            <div className="mt-[16px] grid grid-cols-4 gap-[16px] max-[1000px]:grid-cols-2 max-[560px]:grid-cols-1">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[340px] animate-pulse rounded-[16px] border border-[#ebedf2] bg-[#f7f8fa]"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="mt-[28px] rounded-[16px] border border-[#ebedf2] bg-[#f7f8fa] p-[40px] text-center">
              <p className="m-0 text-[15px] font-bold text-black">
                No products match your current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedArtist("all");
                  setSelectedCategoryId(null);
                  setSaleType("");
                  setSearchInput("");
                  setInStockOnly(false);
                  setPage(0);
                }}
                className="mt-[14px] h-[36px] rounded-full bg-black px-[18px] text-[12px] font-bold text-white hover:bg-[#00cbd5]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="mt-[16px] grid grid-cols-4 gap-[16px] max-[1000px]:grid-cols-2 max-[560px]:grid-cols-1">
              {products.map((item) => {
                const imgSrc =
                  item.thumbnailUrl || "/sites/weverse/hero/slide-15.webp";
                const hasMultiSku = item.skuCount > 1;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#ebedf2] bg-white transition-shadow hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
                  >
                    <div>
                      <Link
                        href={`/shop/${item.slug}`}
                        className="relative block aspect-square w-full overflow-hidden bg-[#f7f8fa]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgSrc}
                          alt={item.name}
                          className={`h-full w-full object-cover transition-transform duration-300 hover:scale-105 ${
                            !item.inStock ? "opacity-60" : ""
                          }`}
                        />
                        {!item.inStock && (
                          <span className="absolute right-[10px] top-[10px] rounded-full bg-black/75 px-[10px] py-[4px] text-[10px] font-extrabold text-white">
                            SOLD OUT
                          </span>
                        )}
                      </Link>
                      <div className="p-[14px]">
                        <div className="flex flex-wrap gap-[4px]">
                          {item.badges.slice(0, 2).map((badge) => (
                            <span
                              key={badge}
                              className={`rounded-[4px] px-[7px] py-[2px] text-[10px] font-extrabold uppercase ${
                                badge === "SOLD OUT"
                                  ? "bg-[#ffe5e5] text-[#c62828]"
                                  : badge === "PRE-ORDER"
                                  ? "bg-[#fff3cd] text-[#856404]"
                                  : "bg-[#dffafb] text-[#008f96]"
                              }`}
                            >
                              {badge}
                            </span>
                          ))}
                        </div>
                        <span className="mt-[6px] block text-[11px] font-bold uppercase text-[#8e8e8e]">
                          {item.fandomName || "IllitOne"}
                        </span>
                        <Link
                          href={`/shop/${item.slug}`}
                          className="mt-[2px] block min-h-[38px] text-[14px] font-bold leading-[19px] text-black no-underline hover:text-[#009ba3]"
                        >
                          {item.name}
                        </Link>
                        {(item.reviewCount ?? 0) > 0 && (
                          <p className="mb-0 mt-[4px] text-[11px] text-[#666666]">
                            ★ {Number(item.avgRating ?? 0).toFixed(1)} (
                            {item.reviewCount}) · {item.soldCount ?? 0} sold
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-black/[0.04] px-[14px] py-[12px]">
                      <strong className="text-[16px] font-extrabold text-black">
                        {formatUsdCents(item.minSkuPrice ?? item.basePrice)}
                      </strong>
                      {!item.inStock ? (
                        <button
                          type="button"
                          disabled
                          className="h-[34px] cursor-not-allowed rounded-full bg-[#e5e8ee] px-[14px] text-[12px] font-bold text-[#8e8e8e]"
                        >
                          Sold Out
                        </button>
                      ) : hasMultiSku ? (
                        <Link
                          href={`/shop/${item.slug}`}
                          className="inline-flex h-[34px] items-center rounded-full bg-black px-[14px] text-[12px] font-bold text-white no-underline transition-colors hover:bg-[#00cbd5]"
                        >
                          Select Options
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={addingId === item.id}
                          onClick={() => void handleQuickAdd(item)}
                          className="h-[34px] rounded-full bg-black px-[14px] text-[12px] font-bold text-white transition-colors hover:bg-[#00cbd5] disabled:opacity-50"
                        >
                          {addingId === item.id ? "Adding..." : "Add to Bag"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-[28px] flex items-center justify-center gap-[10px]">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="h-[36px] rounded-full border border-[#dce0e8] px-[16px] text-[13px] font-bold text-black hover:bg-[#f7f8fa] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-[13px] font-bold text-[#444444]">
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-[36px] rounded-full border border-[#dce0e8] px-[16px] text-[13px] font-bold text-black hover:bg-[#f7f8fa] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </main>

        <WeverseFooter onOpenCookieSettings={openCookieModal} />
      </div>

      {/* Shopping Bag Drawer */}
      {bagOpen && (
        <div
          className="fixed inset-0 z-[140] flex justify-end bg-black/45"
          onClick={() => setBagOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Bag"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-[400px] flex-col bg-white shadow-[-10px_0_32px_rgba(0,0,0,0.2)]"
          >
            <div className="flex items-center justify-between border-b border-[#ebedf2] px-[20px] py-[16px]">
              <strong className="text-[17px] font-extrabold text-black">
                Shopping Bag ({cartCount})
              </strong>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label="Close bag"
                className="flex h-[32px] w-[32px] items-center justify-center rounded-full hover:bg-black/[0.05]"
              >
                <CloseIcon className="h-[18px] w-[18px]" />
              </button>
            </div>

            {cart.length > 0 && (
              <div className="border-b border-[#ebedf2] bg-[#f7f8fa] px-[20px] py-[10px] text-[12px] text-[#444444]">
                {remainingForFreeShipping === 0 ? (
                  <span className="font-bold text-[#008d94]">
                    Free shipping unlocked ($80.00+)!
                  </span>
                ) : (
                  <span>
                    Add{" "}
                    <strong className="text-black">
                      {formatUsdCents(remainingForFreeShipping)}
                    </strong>{" "}
                    more for free shipping ($80.00+)
                  </span>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-[16px]">
              {cart.length === 0 ? (
                <div className="py-[60px] text-center">
                  <p className="text-[14px] text-[#8e8e8e]">
                    Your shopping bag is currently empty.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-[12px]">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-[12px] rounded-[12px] border border-[#ebedf2] p-[10px]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-[58px] w-[58px] shrink-0 rounded-[8px] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="block text-[11px] font-bold text-[#8e8e8e]">
                          {item.artistName}
                        </span>
                        <p className="m-0 truncate text-[13px] font-bold text-black">
                          {item.name}
                        </p>
                        {item.skuLabel && (
                          <span className="block text-[11px] text-[#666666]">
                            {item.skuLabel}
                          </span>
                        )}
                        <strong className="mt-[2px] block text-[13px] font-extrabold text-[#009ba3]">
                          ${(item.priceUsd * item.quantity).toFixed(2)}
                        </strong>
                        {item.available === false && item.unavailableReason && (
                          <span className="block text-[11px] font-bold text-[#c62828]">
                            {item.unavailableReason}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-[6px]">
                        <div className="flex items-center gap-[6px]">
                          <button
                            type="button"
                            onClick={() =>
                              void setCartItemQuantity(item, item.quantity - 1)
                            }
                            className="flex h-[26px] w-[26px] items-center justify-center rounded-full border border-black/15 text-[14px] font-bold"
                          >
                            -
                          </button>
                          <span className="w-[18px] text-center text-[13px] font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void setCartItemQuantity(item, item.quantity + 1)
                            }
                            className="flex h-[26px] w-[26px] items-center justify-center rounded-full border border-black/15 text-[14px] font-bold"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => void removeCartItem(item)}
                          className="text-[11px] font-bold text-[#8e8e8e] hover:text-[#c62828]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-[#ebedf2] p-[18px]">
                <div className="flex items-center justify-between text-[15px]">
                  <span className="font-semibold text-[#666666]">Subtotal</span>
                  <strong className="text-[20px] font-extrabold text-black">
                    {formatUsdCents(subtotalCents)}
                  </strong>
                </div>
                <div className="mt-[14px] flex gap-[8px]">
                  <button
                    type="button"
                    onClick={clearCart}
                    className="h-[44px] rounded-full border border-black/15 bg-white px-[16px] text-[13px] font-bold text-[#666666] hover:bg-[#f7f8fa]"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={handleProceedCheckout}
                    className="h-[44px] flex-1 rounded-full bg-[#00cbd5] text-[14px] font-extrabold text-white hover:bg-[#00b8c1]"
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
