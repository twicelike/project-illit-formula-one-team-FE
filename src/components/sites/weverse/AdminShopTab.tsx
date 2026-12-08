"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ApiError, type FandomSummaryDto, type PageResponse } from "@/lib/api";
import {
  adminShopApi,
  formatUsdCents,
  type AdminCategoryInput,
  type AdminProductInput,
  type AdminProductSkuInput,
  type AdminVoucherInput,
  type CategoryDto,
  type OrderDto,
  type ProductDetailDto,
  type ProductSkuDto,
  type ProductSummaryDto,
  type ReviewDto,
  type ShopAnalyticsOverviewDto,
  type VoucherDto,
} from "@/lib/shopApi";

type ShopAdminSubTab = "overview" | "products" | "orders" | "vouchers" | "reviews";

interface AdminShopTabProps {
  fandoms: FandomSummaryDto[];
  onShowToast: (message: string) => void;
}

function getErrMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message || fallback;
  if (err instanceof Error) return err.message || fallback;
  return fallback;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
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

function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 16);
}

function toBackendLocalDateTime(val: string): string | null {
  const trimmed = val.trim();
  if (!trimmed) return null;
  return trimmed.length === 16 ? `${trimmed}:00` : trimmed;
}

function formatAttrsInput(attrs?: Record<string, string> | null): string {
  if (!attrs) return "";
  return Object.entries(attrs)
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
}

function parseAttrsInput(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of text.split(",")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k && v) result[k] = v;
  }
  return result;
}

const ORDER_STATUS_BADGE: Record<string, string> = {
  PENDING_PAYMENT: "bg-amber-50 text-amber-700 border-amber-200",
  PAID: "bg-sky-50 text-sky-700 border-sky-200",
  CONFIRMED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  PACKING: "bg-violet-50 text-violet-700 border-violet-200",
  SHIPPING: "bg-cyan-50 text-cyan-800 border-cyan-200",
  DELIVERED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  COMPLETED: "bg-emerald-100 text-emerald-800 border-emerald-300",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
};

const ORDER_STATUS_OPTIONS = [
  "PENDING_PAYMENT",
  "PAID",
  "CONFIRMED",
  "PACKING",
  "SHIPPING",
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
];

const SALE_TYPE_OPTIONS = ["NORMAL", "PREORDER", "MEMBERSHIP_ONLY", "LIMITED"];

export function AdminShopTab({ fandoms, onShowToast }: AdminShopTabProps) {
  const [subTab, setSubTab] = useState<ShopAdminSubTab>("overview");

  // ==================== OVERVIEW STATE ====================
  const [overview, setOverview] = useState<ShopAnalyticsOverviewDto | null>(null);
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(10);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // ==================== CATEGORIES & PRODUCTS STATE ====================
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [showCategoryPanel, setShowCategoryPanel] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryDto | null>(null);
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catImageUrl, setCatImageUrl] = useState("");
  const [catOrder, setCatOrder] = useState<string>("0");
  const [catActive, setCatActive] = useState(true);
  const [savingCat, setSavingCat] = useState(false);

  const [productsPage, setProductsPage] =
    useState<PageResponse<ProductSummaryDto> | null>(null);
  const [prodQuery, setProdQuery] = useState("");
  const [prodFandomFilter, setProdFandomFilter] = useState<string>("");
  const [prodPubFilter, setProdPubFilter] = useState<"" | "true" | "false">("");
  const [prodPageNum, setProdPageNum] = useState(0);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Product & SKU Modal State
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDetailDto | null>(
    null
  );
  const [loadingProductDetail, setLoadingProductDetail] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [pName, setPName] = useState("");
  const [pSlug, setPSlug] = useState("");
  const [pFandomId, setPFandomId] = useState<string>("");
  const [pCategoryIds, setPCategoryIds] = useState<number[]>([]);
  const [pBasePrice, setPBasePrice] = useState<string>("2500");
  const [pSaleType, setPSaleType] = useState("NORMAL");
  const [pMaxPerOrder, setPMaxPerOrder] = useState<string>("5");
  const [pPreorderAt, setPPreorderAt] = useState("");
  const [pThumbnailUrl, setPThumbnailUrl] = useState("");
  const [pGalleryText, setPGalleryText] = useState("");
  const [pBadgesText, setPBadgesText] = useState("");
  const [pDescription, setPDescription] = useState("");
  const [pPublished, setPPublished] = useState(true);

  // Option & SKU Editor inside Modal
  const [newOptName, setNewOptName] = useState("");
  const [newOptValues, setNewOptValues] = useState("");
  const [savingOption, setSavingOption] = useState(false);

  const [editingSkuId, setEditingSkuId] = useState<number | null>(null);
  const [skuCode, setSkuCode] = useState("");
  const [skuPrice, setSkuPrice] = useState("2500");
  const [skuStock, setSkuStock] = useState("50");
  const [skuAttrsText, setSkuAttrsText] = useState("");
  const [skuImageUrl, setSkuImageUrl] = useState("");
  const [skuActive, setSkuActive] = useState(true);
  const [savingSku, setSavingSku] = useState(false);

  // ==================== ORDERS STATE ====================
  const [ordersPage, setOrdersPage] = useState<PageResponse<OrderDto> | null>(
    null
  );
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [orderPayFilter, setOrderPayFilter] = useState("");
  const [orderCodeFilter, setOrderCodeFilter] = useState("");
  const [orderPageNum, setOrderPageNum] = useState(0);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<number, string>>(
    {}
  );
  const [cancelReasonDrafts, setCancelReasonDrafts] = useState<
    Record<number, string>
  >({});
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);

  // ==================== VOUCHERS STATE ====================
  const [vouchers, setVouchers] = useState<VoucherDto[]>([]);
  const [loadingVouchers, setLoadingVouchers] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<VoucherDto | null>(null);
  const [vCode, setVCode] = useState("");
  const [vDesc, setVDesc] = useState("");
  const [vFandomId, setVFandomId] = useState("");
  const [vDiscountType, setVDiscountType] = useState<"PERCENT" | "FIXED">(
    "PERCENT"
  );
  const [vDiscountValue, setVDiscountValue] = useState("10");
  const [vMaxDiscount, setVMaxDiscount] = useState("");
  const [vMinOrder, setVMinOrder] = useState("0");
  const [vTotalLimit, setVTotalLimit] = useState("");
  const [vUserLimit, setVUserLimit] = useState("1");
  const [vStartAt, setVStartAt] = useState("");
  const [vEndAt, setVEndAt] = useState("");
  const [vActive, setVActive] = useState(true);
  const [savingVoucher, setSavingVoucher] = useState(false);

  // ==================== REVIEWS STATE ====================
  const [reviewsPage, setReviewsPage] = useState<PageResponse<ReviewDto> | null>(
    null
  );
  const [reviewVisFilter, setReviewVisFilter] = useState<"" | "false" | "true">(
    ""
  );
  const [reviewProdIdFilter, setReviewProdIdFilter] = useState("");
  const [reviewPageNum, setReviewPageNum] = useState(0);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [togglingReviewId, setTogglingReviewId] = useState<number | null>(null);

  // ==================== DATA LOADERS ====================
  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const data = await adminShopApi.getAnalyticsOverview(lowStockThreshold);
      setOverview(data);
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to load shop analytics."));
    } finally {
      setLoadingOverview(false);
    }
  }, [lowStockThreshold, onShowToast]);

  const loadCategories = useCallback(async () => {
    try {
      const list = await adminShopApi.listCategories();
      setCategories(list);
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to load categories."));
    }
  }, [onShowToast]);

  const loadProducts = useCallback(
    async (page = prodPageNum) => {
      setLoadingProducts(true);
      try {
        const res = await adminShopApi.listProducts({
          q: prodQuery.trim() || undefined,
          fandomId: prodFandomFilter ? Number(prodFandomFilter) : undefined,
          isPublished:
            prodPubFilter === "" ? undefined : prodPubFilter === "true",
          page,
          size: 12,
        });
        setProductsPage(res);
      } catch (err) {
        onShowToast(getErrMessage(err, "Failed to load shop products."));
      } finally {
        setLoadingProducts(false);
      }
    },
    [prodPageNum, prodQuery, prodFandomFilter, prodPubFilter, onShowToast]
  );

  const loadOrders = useCallback(
    async (page = orderPageNum) => {
      setLoadingOrders(true);
      try {
        const res = await adminShopApi.listOrders({
          status: orderStatusFilter || undefined,
          paymentStatus: orderPayFilter || undefined,
          orderCode: orderCodeFilter.trim() || undefined,
          page,
          size: 10,
        });
        setOrdersPage(res);
      } catch (err) {
        onShowToast(getErrMessage(err, "Failed to load shop orders."));
      } finally {
        setLoadingOrders(false);
      }
    },
    [
      orderPageNum,
      orderStatusFilter,
      orderPayFilter,
      orderCodeFilter,
      onShowToast,
    ]
  );

  const loadVouchers = useCallback(async () => {
    setLoadingVouchers(true);
    try {
      const list = await adminShopApi.listVouchers();
      setVouchers(list);
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to load vouchers."));
    } finally {
      setLoadingVouchers(false);
    }
  }, [onShowToast]);

  const loadReviews = useCallback(
    async (page = reviewPageNum) => {
      setLoadingReviews(true);
      try {
        const prodIdNum = reviewProdIdFilter.trim()
          ? Number(reviewProdIdFilter.trim())
          : undefined;
        const res = await adminShopApi.listReviews({
          isHidden:
            reviewVisFilter === "" ? undefined : reviewVisFilter === "true",
          productId:
            prodIdNum && !Number.isNaN(prodIdNum) ? prodIdNum : undefined,
          page,
          size: 12,
        });
        setReviewsPage(res);
      } catch (err) {
        onShowToast(getErrMessage(err, "Failed to load reviews."));
      } finally {
        setLoadingReviews(false);
      }
    },
    [reviewPageNum, reviewVisFilter, reviewProdIdFilter, onShowToast]
  );

  useEffect(() => {
    if (subTab === "overview") {
      void loadOverview();
    } else if (subTab === "products") {
      void loadCategories();
      void loadProducts(prodPageNum);
    } else if (subTab === "orders") {
      void loadOrders(orderPageNum);
    } else if (subTab === "vouchers") {
      void loadVouchers();
    } else if (subTab === "reviews") {
      void loadReviews(reviewPageNum);
    }
  }, [
    subTab,
    loadOverview,
    loadCategories,
    loadProducts,
    prodPageNum,
    loadOrders,
    orderPageNum,
    loadVouchers,
    loadReviews,
    reviewPageNum,
  ]);

  // ==================== CATEGORY HANDLERS ====================
  const resetCategoryForm = () => {
    setEditingCat(null);
    setCatName("");
    setCatSlug("");
    setCatDesc("");
    setCatImageUrl("");
    setCatOrder("0");
    setCatActive(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      onShowToast("Category name is required.");
      return;
    }
    setSavingCat(true);
    try {
      const payload: AdminCategoryInput = {
        name: catName.trim(),
        slug: catSlug.trim() || undefined,
        description: catDesc.trim() || undefined,
        imageUrl: catImageUrl.trim() || undefined,
        displayOrder: Number(catOrder) || 0,
        isActive: catActive,
      };
      if (editingCat) {
        await adminShopApi.updateCategory(editingCat.id, payload);
        onShowToast(`Updated category "${payload.name}".`);
      } else {
        await adminShopApi.createCategory(payload);
        onShowToast(`Created category "${payload.name}".`);
      }
      resetCategoryForm();
      await loadCategories();
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to save category."));
    } finally {
      setSavingCat(false);
    }
  };

  const handleToggleCategory = async (cat: CategoryDto) => {
    try {
      await adminShopApi.updateCategory(cat.id, {
        name: cat.name,
        slug: cat.slug,
        description: cat.description ?? undefined,
        imageUrl: cat.imageUrl ?? undefined,
        displayOrder: cat.displayOrder ?? 0,
        isActive: !cat.isActive,
      });
      await loadCategories();
      onShowToast(
        `Category "${cat.name}" ${!cat.isActive ? "activated" : "disabled"}.`
      );
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to update category."));
    }
  };

  const handleDeleteCategory = async (cat: CategoryDto) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await adminShopApi.deleteCategory(cat.id);
      await loadCategories();
      onShowToast(`Deleted category "${cat.name}".`);
    } catch (err) {
      onShowToast(getErrMessage(err, "Cannot delete category."));
    }
  };

  // ==================== PRODUCT & SKU MODAL HANDLERS ====================
  const resetSkuForm = () => {
    setEditingSkuId(null);
    setSkuCode("");
    setSkuPrice(pBasePrice || "2500");
    setSkuStock("50");
    setSkuAttrsText("");
    setSkuImageUrl("");
    setSkuActive(true);
  };

  const populateProductModal = (detail: ProductDetailDto | null) => {
    setEditingProduct(detail);
    if (!detail) {
      setPName("");
      setPSlug("");
      setPFandomId(fandoms[0]?.id ? String(fandoms[0].id) : "");
      setPCategoryIds([]);
      setPBasePrice("2500");
      setPSaleType("NORMAL");
      setPMaxPerOrder("5");
      setPPreorderAt("");
      setPThumbnailUrl("/sites/weverse/hero/slide-15.webp");
      setPGalleryText("");
      setPBadgesText("");
      setPDescription("");
      setPPublished(true);
    } else {
      setPName(detail.name);
      setPSlug(detail.slug);
      setPFandomId(detail.fandomId ? String(detail.fandomId) : "");
      setPCategoryIds(detail.categories.map((c) => c.id));
      setPBasePrice(String(detail.basePrice));
      setPSaleType(detail.saleType || "NORMAL");
      setPMaxPerOrder(detail.maxPerOrder ? String(detail.maxPerOrder) : "");
      setPPreorderAt(toDatetimeLocalValue(detail.preorderReleaseAt));
      setPThumbnailUrl(detail.thumbnailUrl ?? "");
      setPGalleryText((detail.galleryUrls || []).join("\n"));
      setPBadgesText((detail.badges || []).join(", "));
      setPDescription(detail.description ?? "");
      setPPublished(detail.isPublished !== false);
    }
    setNewOptName("");
    setNewOptValues("");
    resetSkuForm();
  };

  const openCreateProductModal = async () => {
    if (categories.length === 0) {
      await loadCategories();
    }
    populateProductModal(null);
    setProductModalOpen(true);
  };

  const openEditProductModal = async (productId: number) => {
    setProductModalOpen(true);
    setLoadingProductDetail(true);
    try {
      if (categories.length === 0) {
        await loadCategories();
      }
      const detail = await adminShopApi.getProductDetail(productId);
      populateProductModal(detail);
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to load product detail."));
      setProductModalOpen(false);
    } finally {
      setLoadingProductDetail(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) {
      onShowToast("Product name is required.");
      return;
    }
    const basePriceNum = Number(pBasePrice);
    if (!Number.isFinite(basePriceNum) || basePriceNum < 0) {
      onShowToast("Base price (cents) must be a valid non-negative number.");
      return;
    }

    setSavingProduct(true);
    try {
      const payload: AdminProductInput = {
        name: pName.trim(),
        slug: pSlug.trim() || undefined,
        fandomId: pFandomId ? Number(pFandomId) : null,
        categoryIds: pCategoryIds,
        description: pDescription.trim() || undefined,
        basePrice: Math.round(basePriceNum),
        thumbnailUrl: pThumbnailUrl.trim() || undefined,
        galleryUrls: pGalleryText
          .split(/[\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        saleType: pSaleType,
        badges: pBadgesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        maxPerOrder: pMaxPerOrder.trim() ? Number(pMaxPerOrder) : undefined,
        preorderReleaseAt:
          pSaleType === "PREORDER" ? toBackendLocalDateTime(pPreorderAt) : null,
        isPublished: pPublished,
      };

      const saved = editingProduct
        ? await adminShopApi.updateProduct(editingProduct.id, payload)
        : await adminShopApi.createProduct(payload);

      populateProductModal(saved);
      onShowToast(
        editingProduct
          ? `Updated product "${saved.name}".`
          : `Created product "${saved.name}". Now add SKUs if needed.`
      );
      await loadProducts(prodPageNum);
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to save product."));
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductPublish = async (prod: ProductSummaryDto) => {
    try {
      const next = !prod.isPublished;
      await adminShopApi.updatePublishStatus(prod.id, next);
      onShowToast(`Product "${prod.name}" ${next ? "published" : "unpublished"}.`);
      await loadProducts(prodPageNum);
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to update publish status."));
    }
  };

  const handleDeleteProduct = async (prod: ProductSummaryDto) => {
    if (!window.confirm(`Soft-delete product "${prod.name}"?`)) return;
    try {
      await adminShopApi.deleteProduct(prod.id);
      onShowToast(`Removed product "${prod.name}".`);
      await loadProducts(prodPageNum);
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to delete product."));
    }
  };

  const handleAddOption = async () => {
    if (!editingProduct || !newOptName.trim()) {
      onShowToast("Option name is required.");
      return;
    }
    setSavingOption(true);
    try {
      const values = newOptValues
        .split(",")
        .map((v, idx) => ({
          value: v.trim(),
          displayOrder: idx,
        }))
        .filter((v) => v.value.length > 0);

      await adminShopApi.createOption(editingProduct.id, {
        name: newOptName.trim(),
        position: editingProduct.options.length,
        values,
      });
      const refreshed = await adminShopApi.getProductDetail(editingProduct.id);
      setEditingProduct(refreshed);
      setNewOptName("");
      setNewOptValues("");
      onShowToast("Added product option.");
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to add option."));
    } finally {
      setSavingOption(false);
    }
  };

  const handleDeleteOption = async (optionId: number) => {
    if (!editingProduct) return;
    try {
      await adminShopApi.deleteOption(editingProduct.id, optionId);
      const refreshed = await adminShopApi.getProductDetail(editingProduct.id);
      setEditingProduct(refreshed);
      onShowToast("Deleted product option.");
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to delete option."));
    }
  };

  const startEditSku = (sku: ProductSkuDto) => {
    setEditingSkuId(sku.id);
    setSkuCode(sku.code);
    setSkuPrice(String(sku.price));
    setSkuStock(String(sku.stock));
    setSkuAttrsText(formatAttrsInput(sku.attributeCombination));
    setSkuImageUrl(sku.imageUrl ?? "");
    setSkuActive(sku.isActive !== false);
  };

  const handleSaveSku = async () => {
    if (!editingProduct) return;
    if (!skuCode.trim()) {
      onShowToast("SKU code is required.");
      return;
    }
    setSavingSku(true);
    try {
      const payload: AdminProductSkuInput = {
        code: skuCode.trim(),
        price: Math.max(0, Math.round(Number(skuPrice) || 0)),
        stock: Math.max(0, Math.round(Number(skuStock) || 0)),
        attributeCombination: parseAttrsInput(skuAttrsText),
        imageUrl: skuImageUrl.trim() || undefined,
        isActive: skuActive,
      };
      if (editingSkuId) {
        await adminShopApi.updateSku(editingProduct.id, editingSkuId, payload);
        onShowToast(`Updated SKU ${payload.code}.`);
      } else {
        await adminShopApi.createSku(editingProduct.id, payload);
        onShowToast(`Created SKU ${payload.code}.`);
      }
      const refreshed = await adminShopApi.getProductDetail(editingProduct.id);
      setEditingProduct(refreshed);
      resetSkuForm();
      await loadProducts(prodPageNum);
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to save SKU."));
    } finally {
      setSavingSku(false);
    }
  };

  const handleDeactivateSku = async (sku: ProductSkuDto) => {
    if (!editingProduct) return;
    if (!window.confirm(`Deactivate SKU "${sku.code}"?`)) return;
    try {
      await adminShopApi.deactivateSku(editingProduct.id, sku.id);
      const refreshed = await adminShopApi.getProductDetail(editingProduct.id);
      setEditingProduct(refreshed);
      onShowToast(`Deactivated SKU ${sku.code}.`);
      await loadProducts(prodPageNum);
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to deactivate SKU."));
    }
  };

  // ==================== ORDER HANDLERS ====================
  const handleUpdateOrderStatus = async (order: OrderDto, nextStatus: string) => {
    const tracking = (trackingDrafts[order.id] ?? order.trackingNumber ?? "").trim();
    const cancelReason = (
      cancelReasonDrafts[order.id] ??
      order.cancelReason ??
      ""
    ).trim();

    if (nextStatus === "SHIPPING" && !tracking) {
      onShowToast("Please enter a tracking number before marking SHIPPING.");
      return;
    }
    if (
      nextStatus === "CANCELLED" &&
      !window.confirm(`Cancel order ${order.orderCode}?`)
    ) {
      return;
    }

    setUpdatingOrderId(order.id);
    try {
      const updated = await adminShopApi.updateOrderStatus(order.id, {
        status: nextStatus,
        trackingNumber: tracking || undefined,
        cancelReason: cancelReason || undefined,
      });
      setOrdersPage((prev) =>
        prev
          ? {
              ...prev,
              content: prev.content.map((item) =>
                item.id === updated.id ? updated : item
              ),
            }
          : prev
      );
      onShowToast(`Order ${order.orderCode} updated to ${updated.status}.`);
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to update order status."));
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // ==================== VOUCHER HANDLERS ====================
  const resetVoucherForm = () => {
    setEditingVoucher(null);
    setVCode("");
    setVDesc("");
    setVFandomId("");
    setVDiscountType("PERCENT");
    setVDiscountValue("10");
    setVMaxDiscount("");
    setVMinOrder("0");
    setVTotalLimit("");
    setVUserLimit("1");
    setVStartAt("");
    setVEndAt("");
    setVActive(true);
  };

  const startEditVoucher = (v: VoucherDto) => {
    setEditingVoucher(v);
    setVCode(v.code);
    setVDesc(v.description ?? "");
    setVFandomId(v.fandomId ? String(v.fandomId) : "");
    setVDiscountType(v.discountType === "FIXED" ? "FIXED" : "PERCENT");
    setVDiscountValue(String(v.discountValue));
    setVMaxDiscount(v.maxDiscountAmount != null ? String(v.maxDiscountAmount) : "");
    setVMinOrder(v.minOrderValue != null ? String(v.minOrderValue) : "0");
    setVTotalLimit(v.totalUsageLimit != null ? String(v.totalUsageLimit) : "");
    setVUserLimit(v.userUsageLimit != null ? String(v.userUsageLimit) : "1");
    setVStartAt(toDatetimeLocalValue(v.startAt));
    setVEndAt(toDatetimeLocalValue(v.endAt));
    setVActive(v.isActive !== false);
  };

  const handleSaveVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vCode.trim()) {
      onShowToast("Voucher code is required.");
      return;
    }
    setSavingVoucher(true);
    try {
      const payload: AdminVoucherInput = {
        code: vCode.trim().toUpperCase(),
        description: vDesc.trim() || undefined,
        fandomId: vFandomId ? Number(vFandomId) : null,
        discountType: vDiscountType,
        discountValue: Math.max(1, Math.round(Number(vDiscountValue) || 1)),
        maxDiscountAmount: vMaxDiscount.trim()
          ? Math.round(Number(vMaxDiscount))
          : null,
        minOrderValue: Math.max(0, Math.round(Number(vMinOrder) || 0)),
        totalUsageLimit: vTotalLimit.trim()
          ? Math.round(Number(vTotalLimit))
          : null,
        userUsageLimit: vUserLimit.trim()
          ? Math.round(Number(vUserLimit))
          : null,
        startAt: toBackendLocalDateTime(vStartAt),
        endAt: toBackendLocalDateTime(vEndAt),
        isActive: vActive,
      };
      if (editingVoucher) {
        await adminShopApi.updateVoucher(editingVoucher.id, payload);
        onShowToast(`Updated voucher ${payload.code}.`);
      } else {
        await adminShopApi.createVoucher(payload);
        onShowToast(`Created voucher ${payload.code}.`);
      }
      resetVoucherForm();
      await loadVouchers();
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to save voucher."));
    } finally {
      setSavingVoucher(false);
    }
  };

  const handleToggleVoucher = async (v: VoucherDto) => {
    try {
      const next = !v.isActive;
      await adminShopApi.toggleVoucherActive(v.id, next);
      onShowToast(`Voucher ${v.code} ${next ? "activated" : "deactivated"}.`);
      await loadVouchers();
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to update voucher status."));
    }
  };

  // ==================== REVIEW HANDLERS ====================
  const handleToggleReviewVisibility = async (rev: ReviewDto) => {
    setTogglingReviewId(rev.id);
    try {
      const nextHidden = !rev.isHidden;
      const updated = await adminShopApi.updateReviewVisibility(
        rev.id,
        nextHidden
      );
      setReviewsPage((prev) =>
        prev
          ? {
              ...prev,
              content: prev.content.map((item) =>
                item.id === updated.id ? updated : item
              ),
            }
          : prev
      );
      onShowToast(
        nextHidden ? "Review hidden from public catalog." : "Review restored."
      );
    } catch (err) {
      onShowToast(getErrMessage(err, "Failed to update review visibility."));
    } finally {
      setTogglingReviewId(null);
    }
  };

  // ==================== RENDER ====================
  return (
    <div className="space-y-[20px]">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-[12px] rounded-[18px] border border-[#ebebef] bg-white px-[20px] py-[14px] shadow-sm">
        <div>
          <h2 className="text-[18px] font-black text-[#121417]">
            IllitOne Shop Administration
          </h2>
          <p className="text-[12.5px] font-medium text-[#6f7682]">
            Manage catalog SKUs, categories, order fulfillment, vouchers, and
            verified purchase reviews.
          </p>
        </div>

        <div className="flex flex-wrap gap-[8px]">
          {(
            [
              { id: "overview", label: "Overview & Analytics" },
              { id: "products", label: "Products & Categories" },
              { id: "orders", label: "Orders Fulfillment" },
              { id: "vouchers", label: "Vouchers" },
              { id: "reviews", label: "Reviews" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`rounded-full px-[14px] py-[7px] text-[12.5px] font-extrabold transition-colors ${
                subTab === item.id
                  ? "bg-[#121417] text-white"
                  : "bg-[#f3f5f8] text-[#454c57] hover:bg-[#e6eaf0]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* ==================== 1. OVERVIEW ==================== */}
      {subTab === "overview" && (
        <div className="space-y-[20px]">
          <div className="flex flex-wrap items-center justify-between gap-[12px] rounded-[18px] border border-[#ebebef] bg-white px-[20px] py-[14px]">
            <div className="flex items-center gap-[10px]">
              <label className="text-[12.5px] font-bold text-[#4b5260]">
                Low-stock threshold:
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={lowStockThreshold}
                  onChange={(e) =>
                    setLowStockThreshold(Math.max(1, Number(e.target.value) || 10))
                  }
                  className="ml-[8px] w-[76px] rounded-[10px] border border-[#dfe3ea] px-[10px] py-[5px] text-[13px] font-bold text-[#121417]"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={loadingOverview}
              className="rounded-full bg-[#00cbd5] px-[16px] py-[7px] text-[12.5px] font-extrabold text-white hover:bg-[#00b5bf] disabled:opacity-50"
            >
              {loadingOverview ? "Refreshing..." : "Refresh Overview"}
            </button>
          </div>

          {overview && (
            <>
              <div className="grid grid-cols-1 gap-[14px] md:grid-cols-3">
                <div className="rounded-[18px] border border-[#ebebef] bg-white p-[20px] shadow-sm">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[#747b88]">
                    Net Recognized Revenue
                  </p>
                  <p className="mt-[6px] text-[28px] font-black text-[#121417]">
                    {formatUsdCents(overview.totalRevenueCents)}
                  </p>
                  <p className="mt-[4px] text-[12px] text-[#6f7682]">
                    Paid, shipped & completed orders
                  </p>
                </div>

                <div className="rounded-[18px] border border-[#ebebef] bg-white p-[20px] shadow-sm">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[#747b88]">
                    Total Shop Orders
                  </p>
                  <p className="mt-[6px] text-[28px] font-black text-[#121417]">
                    {overview.totalOrders}
                  </p>
                  <p className="mt-[4px] text-[12px] text-[#6f7682]">
                    Across all payment methods
                  </p>
                </div>

                <div className="rounded-[18px] border border-[#ebebef] bg-white p-[20px] shadow-sm">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[#747b88]">
                    Order Status Breakdown
                  </p>
                  <div className="mt-[10px] flex flex-wrap gap-[6px]">
                    {Object.entries(overview.orderCountsByStatus || {}).map(
                      ([st, cnt]) => (
                        <span
                          key={st}
                          className={`rounded-full border px-[10px] py-[3px] text-[11px] font-extrabold ${
                            ORDER_STATUS_BADGE[st] ??
                            "bg-gray-100 text-gray-700 border-gray-200"
                          }`}
                        >
                          {st}: {cnt}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
                {/* Top Selling Products */}
                <section className="rounded-[20px] border border-[#ebebef] bg-white p-[20px] shadow-sm">
                  <h3 className="text-[16px] font-black text-[#121417]">
                    Top Selling Products
                  </h3>
                  {overview.topSellingProducts.length === 0 ? (
                    <p className="mt-[12px] text-[13px] text-[#747b88]">
                      No product sales data yet.
                    </p>
                  ) : (
                    <div className="mt-[12px] divide-y divide-[#f0f2f5]">
                      {overview.topSellingProducts.map((p) => (
                        <div
                          key={p.productId}
                          className="flex items-center justify-between gap-[12px] py-[10px]"
                        >
                          <div className="flex min-w-0 items-center gap-[10px]">
                            <img
                              src={
                                p.thumbnailUrl ||
                                "/sites/weverse/hero/slide-15.webp"
                              }
                              alt={p.name}
                              className="h-[42px] w-[42px] shrink-0 rounded-[10px] border border-[#eceef2] object-cover"
                            />
                            <div className="min-w-0">
                              <Link
                                href={`/shop/${p.slug}`}
                                className="block truncate text-[13.5px] font-bold text-[#121417] hover:text-[#00a8b1]"
                              >
                                {p.name}
                              </Link>
                              <p className="text-[12px] text-[#747b88]">
                                {formatUsdCents(p.basePrice)}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#eefbfd] px-[10px] py-[4px] text-[12px] font-extrabold text-[#008d95]">
                            {p.soldCount} sold
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Low Stock SKUs */}
                <section className="rounded-[20px] border border-[#ebebef] bg-white p-[20px] shadow-sm">
                  <h3 className="text-[16px] font-black text-[#121417]">
                    Low Stock SKUs (&le; {lowStockThreshold})
                  </h3>
                  {overview.lowStockSkus.length === 0 ? (
                    <p className="mt-[12px] text-[13px] text-emerald-700 font-semibold">
                      All active SKUs are healthy above {lowStockThreshold} units.
                    </p>
                  ) : (
                    <div className="mt-[12px] max-h-[360px] divide-y divide-[#f0f2f5] overflow-y-auto pr-[4px]">
                      {overview.lowStockSkus.map((sku) => (
                        <div
                          key={sku.skuId}
                          className="flex items-center justify-between gap-[10px] py-[10px]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-bold text-[#121417]">
                              {sku.productName}
                            </p>
                            <p className="text-[12px] text-[#6f7682]">
                              SKU: <span className="font-mono">{sku.skuCode}</span>{" "}
                              &bull; {formatUsdCents(sku.price)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-[8px]">
                            <span
                              className={`rounded-full px-[10px] py-[3px] text-[11.5px] font-extrabold ${
                                sku.stock === 0
                                  ? "bg-rose-100 text-rose-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {sku.stock} left
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setSubTab("products");
                                void openEditProductModal(sku.productId);
                              }}
                              className="rounded-full border border-[#d6dce5] px-[10px] py-[4px] text-[11.5px] font-bold text-[#121417] hover:bg-[#f5f7fa]"
                            >
                              Restock
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== 2. PRODUCTS & CATEGORIES ==================== */}
      {subTab === "products" && (
        <div className="space-y-[18px]">
          {/* Categories Management Toggle & Panel */}
          <section className="rounded-[20px] border border-[#ebebef] bg-white p-[20px] shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-[12px]">
              <div>
                <h3 className="text-[16px] font-black text-[#121417]">
                  Shop Categories ({categories.length})
                </h3>
                <p className="text-[12px] text-[#747b88]">
                  Organize storefront navigation tabs and filter groups.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCategoryPanel((prev) => !prev)}
                className="rounded-full border border-[#d6dce5] px-[14px] py-[6px] text-[12.5px] font-bold text-[#121417] hover:bg-[#f4f6f9]"
              >
                {showCategoryPanel ? "Hide Categories" : "Manage Categories"}
              </button>
            </div>

            {showCategoryPanel && (
              <div className="mt-[16px] grid grid-cols-1 gap-[18px] border-t border-[#f0f2f5] pt-[16px] lg:grid-cols-12">
                <form
                  onSubmit={handleSaveCategory}
                  className="space-y-[10px] rounded-[14px] bg-[#f8f9fb] p-[14px] lg:col-span-5"
                >
                  <p className="text-[13.5px] font-black text-[#121417]">
                    {editingCat
                      ? `Edit Category #${editingCat.id}`
                      : "Create Category"}
                  </p>
                  <div className="grid grid-cols-1 gap-[8px] sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Category Name *"
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      className="rounded-[10px] border border-[#dfe3ea] bg-white px-[10px] py-[7px] text-[13px]"
                    />
                    <input
                      type="text"
                      placeholder="Slug (optional)"
                      value={catSlug}
                      onChange={(e) => setCatSlug(e.target.value)}
                      className="rounded-[10px] border border-[#dfe3ea] bg-white px-[10px] py-[7px] text-[13px]"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Description"
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    className="w-full rounded-[10px] border border-[#dfe3ea] bg-white px-[10px] py-[7px] text-[13px]"
                  />
                  <div className="grid grid-cols-2 gap-[8px]">
                    <input
                      type="text"
                      placeholder="Image URL"
                      value={catImageUrl}
                      onChange={(e) => setCatImageUrl(e.target.value)}
                      className="rounded-[10px] border border-[#dfe3ea] bg-white px-[10px] py-[7px] text-[13px]"
                    />
                    <input
                      type="number"
                      placeholder="Display Order"
                      value={catOrder}
                      onChange={(e) => setCatOrder(e.target.value)}
                      className="rounded-[10px] border border-[#dfe3ea] bg-white px-[10px] py-[7px] text-[13px]"
                    />
                  </div>
                  <label className="flex items-center gap-[8px] text-[12.5px] font-bold text-[#343a44]">
                    <input
                      type="checkbox"
                      checked={catActive}
                      onChange={(e) => setCatActive(e.target.checked)}
                    />
                    Active in storefront
                  </label>
                  <div className="flex gap-[8px]">
                    <button
                      type="submit"
                      disabled={savingCat}
                      className="rounded-full bg-[#121417] px-[14px] py-[7px] text-[12.5px] font-extrabold text-white hover:bg-[#2a2f37] disabled:opacity-50"
                    >
                      {savingCat
                        ? "Saving..."
                        : editingCat
                        ? "Save Changes"
                        : "Add Category"}
                    </button>
                    {editingCat && (
                      <button
                        type="button"
                        onClick={resetCategoryForm}
                        className="rounded-full border border-[#d6dce5] px-[12px] py-[7px] text-[12.5px] font-bold text-[#4b5260]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="space-y-[8px] lg:col-span-7">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex flex-wrap items-center justify-between gap-[10px] rounded-[12px] border border-[#eceef2] px-[14px] py-[10px]"
                    >
                      <div>
                        <p className="text-[13.5px] font-bold text-[#121417]">
                          {cat.name}{" "}
                          <span className="font-mono text-[11.5px] font-normal text-[#747b88]">
                            ({cat.slug})
                          </span>
                        </p>
                        {cat.description && (
                          <p className="text-[12px] text-[#6f7682]">
                            {cat.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-[6px]">
                        <button
                          type="button"
                          onClick={() => void handleToggleCategory(cat)}
                          className={`rounded-full px-[10px] py-[4px] text-[11.5px] font-extrabold ${
                            cat.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {cat.isActive ? "Active" : "Hidden"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat(cat);
                            setCatName(cat.name);
                            setCatSlug(cat.slug);
                            setCatDesc(cat.description ?? "");
                            setCatImageUrl(cat.imageUrl ?? "");
                            setCatOrder(String(cat.displayOrder ?? 0));
                            setCatActive(cat.isActive !== false);
                          }}
                          className="rounded-full border border-[#d6dce5] px-[10px] py-[4px] text-[11.5px] font-bold text-[#121417]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCategory(cat)}
                          className="rounded-full border border-rose-200 px-[10px] py-[4px] text-[11.5px] font-bold text-rose-600"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Products List & Filter Bar */}
          <section className="rounded-[20px] border border-[#ebebef] bg-white p-[20px] shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-[12px]">
              <div className="flex flex-wrap items-center gap-[8px]">
                <input
                  type="text"
                  placeholder="Search product name..."
                  value={prodQuery}
                  onChange={(e) => {
                    setProdQuery(e.target.value);
                    setProdPageNum(0);
                  }}
                  className="w-[210px] rounded-[10px] border border-[#dfe3ea] px-[12px] py-[7px] text-[13px]"
                />
                <select
                  value={prodFandomFilter}
                  onChange={(e) => {
                    setProdFandomFilter(e.target.value);
                    setProdPageNum(0);
                  }}
                  className="rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                >
                  <option value="">All Artists</option>
                  {fandoms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <select
                  value={prodPubFilter}
                  onChange={(e) => {
                    setProdPubFilter(
                      e.target.value as "" | "true" | "false"
                    );
                    setProdPageNum(0);
                  }}
                  className="rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                >
                  <option value="">All Status</option>
                  <option value="true">Published</option>
                  <option value="false">Draft / Unpublished</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => void openCreateProductModal()}
                className="rounded-full bg-[#00cbd5] px-[16px] py-[8px] text-[13px] font-extrabold text-white shadow-sm hover:bg-[#00b5bf]"
              >
                + New Product
              </button>
            </div>

            {loadingProducts && !productsPage ? (
              <p className="mt-[20px] text-[13px] text-[#747b88]">
                Loading products...
              </p>
            ) : (
              <>
                <div className="mt-[16px] overflow-x-auto">
                  <table className="w-full min-w-[780px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[#eceef2] text-[11.5px] font-extrabold uppercase text-[#747b88]">
                        <th className="py-[10px] pr-[12px]">Product</th>
                        <th className="py-[10px] pr-[12px]">Artist</th>
                        <th className="py-[10px] pr-[12px]">Sale Type</th>
                        <th className="py-[10px] pr-[12px]">Price</th>
                        <th className="py-[10px] pr-[12px]">Stock / SKUs</th>
                        <th className="py-[10px] pr-[12px]">Status</th>
                        <th className="py-[10px] text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f2f4f7]">
                      {(productsPage?.content || []).map((prod) => (
                        <tr key={prod.id} className="hover:bg-[#fafbfc]">
                          <td className="py-[10px] pr-[12px]">
                            <div className="flex items-center gap-[10px]">
                              <img
                                src={
                                  prod.thumbnailUrl ||
                                  "/sites/weverse/hero/slide-15.webp"
                                }
                                alt={prod.name}
                                className="h-[44px] w-[44px] shrink-0 rounded-[10px] border border-[#eceef2] object-cover"
                              />
                              <div>
                                <p className="font-bold text-[#121417]">
                                  {prod.name}
                                </p>
                                <p className="font-mono text-[11px] text-[#747b88]">
                                  /{prod.slug}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-[10px] pr-[12px] font-semibold text-[#454c57]">
                            {prod.fandomName || "Global"}
                          </td>
                          <td className="py-[10px] pr-[12px]">
                            <span className="rounded-full bg-[#f2f4f8] px-[9px] py-[3px] text-[11px] font-bold text-[#343a44]">
                              {prod.saleType}
                            </span>
                          </td>
                          <td className="py-[10px] pr-[12px] font-bold text-[#121417]">
                            {formatUsdCents(prod.minSkuPrice ?? prod.basePrice)}
                          </td>
                          <td className="py-[10px] pr-[12px]">
                            <span
                              className={`font-bold ${
                                prod.totalStock > 0
                                  ? "text-emerald-700"
                                  : "text-rose-600"
                              }`}
                            >
                              {prod.totalStock}
                            </span>{" "}
                            <span className="text-[11.5px] text-[#747b88]">
                              ({prod.skuCount} SKUs)
                            </span>
                          </td>
                          <td className="py-[10px] pr-[12px]">
                            <button
                              type="button"
                              onClick={() =>
                                void handleToggleProductPublish(prod)
                              }
                              className={`rounded-full px-[10px] py-[3px] text-[11.5px] font-extrabold ${
                                prod.isPublished
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {prod.isPublished ? "Published" : "Draft"}
                            </button>
                          </td>
                          <td className="py-[10px] text-right">
                            <div className="inline-flex gap-[6px]">
                              <button
                                type="button"
                                onClick={() => void openEditProductModal(prod.id)}
                                className="rounded-full border border-[#d6dce5] px-[12px] py-[5px] text-[12px] font-bold text-[#121417] hover:bg-[#f5f7fa]"
                              >
                                Edit & SKUs
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(prod)}
                                className="rounded-full border border-rose-200 px-[12px] py-[5px] text-[12px] font-bold text-rose-600 hover:bg-rose-50"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {productsPage?.content.length === 0 && (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-[24px] text-center text-[13px] text-[#747b88]"
                          >
                            No matching products found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {productsPage && productsPage.totalPages > 1 && (
                  <div className="mt-[16px] flex items-center justify-between">
                    <span className="text-[12.5px] text-[#747b88]">
                      Page {productsPage.page + 1} of {productsPage.totalPages}{" "}
                      ({productsPage.totalElements} products)
                    </span>
                    <div className="flex gap-[8px]">
                      <button
                        type="button"
                        disabled={productsPage.page === 0}
                        onClick={() => setProdPageNum((p) => Math.max(0, p - 1))}
                        className="rounded-full border border-[#d6dce5] px-[12px] py-[5px] text-[12px] font-bold disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={productsPage.last}
                        onClick={() => setProdPageNum((p) => p + 1)}
                        className="rounded-full border border-[#d6dce5] px-[12px] py-[5px] text-[12px] font-bold disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {/* ==================== 3. ORDERS FULFILLMENT ==================== */}
      {subTab === "orders" && (
        <section className="rounded-[20px] border border-[#ebebef] bg-white p-[20px] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-[10px]">
            <div className="flex flex-wrap items-center gap-[8px]">
              <input
                type="text"
                placeholder="Order code (e.g. WVS-...)"
                value={orderCodeFilter}
                onChange={(e) => {
                  setOrderCodeFilter(e.target.value);
                  setOrderPageNum(0);
                }}
                className="w-[200px] rounded-[10px] border border-[#dfe3ea] px-[12px] py-[7px] text-[13px]"
              />
              <select
                value={orderStatusFilter}
                onChange={(e) => {
                  setOrderStatusFilter(e.target.value);
                  setOrderPageNum(0);
                }}
                className="rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
              >
                <option value="">All Order Statuses</option>
                {ORDER_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <select
                value={orderPayFilter}
                onChange={(e) => {
                  setOrderPayFilter(e.target.value);
                  setOrderPageNum(0);
                }}
                className="rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
              >
                <option value="">All Payment Statuses</option>
                <option value="UNPAID">UNPAID</option>
                <option value="PAID">PAID</option>
                <option value="REFUNDED">REFUNDED</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => void loadOrders(orderPageNum)}
              className="rounded-full border border-[#d6dce5] px-[14px] py-[6px] text-[12.5px] font-bold text-[#121417]"
            >
              Refresh
            </button>
          </div>

          {loadingOrders && !ordersPage ? (
            <p className="mt-[18px] text-[13px] text-[#747b88]">
              Loading orders...
            </p>
          ) : (
            <div className="mt-[16px] space-y-[12px]">
              {(ordersPage?.content || []).map((ord) => {
                const trackingVal =
                  trackingDrafts[ord.id] ?? ord.trackingNumber ?? "";
                const cancelVal =
                  cancelReasonDrafts[ord.id] ?? ord.cancelReason ?? "";
                const isClosed =
                  ord.status === "COMPLETED" || ord.status === "CANCELLED";

                return (
                  <div
                    key={ord.id}
                    className="rounded-[16px] border border-[#eaecf0] p-[16px]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-[12px]">
                      <div>
                        <div className="flex flex-wrap items-center gap-[8px]">
                          <span className="font-mono text-[14px] font-black text-[#121417]">
                            {ord.orderCode}
                          </span>
                          <span
                            className={`rounded-full border px-[10px] py-[2px] text-[11px] font-extrabold ${
                              ORDER_STATUS_BADGE[ord.status] ??
                              "bg-gray-100 text-gray-700 border-gray-200"
                            }`}
                          >
                            {ord.status}
                          </span>
                          <span className="rounded-full bg-[#f2f4f7] px-[9px] py-[2px] text-[11px] font-bold text-[#454c57]">
                            {ord.paymentMethod} &bull; {ord.paymentStatus}
                          </span>
                        </div>
                        <p className="mt-[4px] text-[12.5px] text-[#454c57]">
                          Recipient: <strong>{ord.recipientName}</strong> (
                          {ord.recipientPhone}) &mdash; {ord.shippingAddress}
                        </p>
                        <p className="text-[11.5px] text-[#747b88]">
                          Placed {formatDateTime(ord.createdAt)} &bull;{" "}
                          {ord.items.length} item(s)
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-[16px] font-black text-[#121417]">
                          {formatUsdCents(ord.totalAmount)}
                        </p>
                        {ord.jellyAmount ? (
                          <p className="text-[11.5px] font-bold text-[#008d95]">
                            {ord.jellyAmount} Jelly
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {/* Items summary */}
                    <div className="mt-[10px] flex flex-wrap gap-[8px]">
                      {ord.items.map((it) => (
                        <span
                          key={it.id}
                          className="rounded-[8px] bg-[#f7f8fa] px-[10px] py-[4px] text-[12px] text-[#343a44]"
                        >
                          {it.productName} &times; {it.quantity}
                        </span>
                      ))}
                    </div>

                    {/* Fulfillment Controls */}
                    {!isClosed && (
                      <div className="mt-[12px] flex flex-wrap items-center gap-[8px] border-t border-[#f1f3f6] pt-[12px]">
                        <input
                          type="text"
                          placeholder="Tracking number (required for SHIPPING)"
                          value={trackingVal}
                          onChange={(e) =>
                            setTrackingDrafts((prev) => ({
                              ...prev,
                              [ord.id]: e.target.value,
                            }))
                          }
                          className="w-[240px] rounded-[9px] border border-[#dfe3ea] px-[10px] py-[5px] text-[12px]"
                        />
                        <input
                          type="text"
                          placeholder="Cancel reason (if cancelling)"
                          value={cancelVal}
                          onChange={(e) =>
                            setCancelReasonDrafts((prev) => ({
                              ...prev,
                              [ord.id]: e.target.value,
                            }))
                          }
                          className="w-[200px] rounded-[9px] border border-[#dfe3ea] px-[10px] py-[5px] text-[12px]"
                        />

                        {(ord.status === "PENDING_PAYMENT" ||
                          ord.status === "PAID") && (
                          <button
                            type="button"
                            disabled={updatingOrderId === ord.id}
                            onClick={() =>
                              void handleUpdateOrderStatus(ord, "CONFIRMED")
                            }
                            className="rounded-full bg-indigo-600 px-[12px] py-[5px] text-[11.5px] font-extrabold text-white disabled:opacity-50"
                          >
                            Confirm
                          </button>
                        )}
                        {(ord.status === "PAID" ||
                          ord.status === "CONFIRMED") && (
                          <button
                            type="button"
                            disabled={updatingOrderId === ord.id}
                            onClick={() =>
                              void handleUpdateOrderStatus(ord, "PACKING")
                            }
                            className="rounded-full bg-violet-600 px-[12px] py-[5px] text-[11.5px] font-extrabold text-white disabled:opacity-50"
                          >
                            Mark Packing
                          </button>
                        )}
                        {(ord.status === "CONFIRMED" ||
                          ord.status === "PACKING") && (
                          <button
                            type="button"
                            disabled={updatingOrderId === ord.id}
                            onClick={() =>
                              void handleUpdateOrderStatus(ord, "SHIPPING")
                            }
                            className="rounded-full bg-[#00cbd5] px-[12px] py-[5px] text-[11.5px] font-extrabold text-white disabled:opacity-50"
                          >
                            Ship Order
                          </button>
                        )}
                        {ord.status === "SHIPPING" && (
                          <button
                            type="button"
                            disabled={updatingOrderId === ord.id}
                            onClick={() =>
                              void handleUpdateOrderStatus(ord, "DELIVERED")
                            }
                            className="rounded-full bg-emerald-600 px-[12px] py-[5px] text-[11.5px] font-extrabold text-white disabled:opacity-50"
                          >
                            Mark Delivered
                          </button>
                        )}
                        {ord.status !== "DELIVERED" && (
                          <button
                            type="button"
                            disabled={updatingOrderId === ord.id}
                            onClick={() =>
                              void handleUpdateOrderStatus(ord, "CANCELLED")
                            }
                            className="rounded-full border border-rose-200 px-[12px] py-[5px] text-[11.5px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                          >
                            Cancel Order
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {ordersPage?.content.length === 0 && (
                <p className="py-[24px] text-center text-[13px] text-[#747b88]">
                  No orders found for the current filters.
                </p>
              )}

              {ordersPage && ordersPage.totalPages > 1 && (
                <div className="flex items-center justify-between pt-[8px]">
                  <span className="text-[12.5px] text-[#747b88]">
                    Page {ordersPage.page + 1} of {ordersPage.totalPages} (
                    {ordersPage.totalElements} orders)
                  </span>
                  <div className="flex gap-[8px]">
                    <button
                      type="button"
                      disabled={ordersPage.page === 0}
                      onClick={() => setOrderPageNum((p) => Math.max(0, p - 1))}
                      className="rounded-full border border-[#d6dce5] px-[12px] py-[5px] text-[12px] font-bold disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={ordersPage.last}
                      onClick={() => setOrderPageNum((p) => p + 1)}
                      className="rounded-full border border-[#d6dce5] px-[12px] py-[5px] text-[12px] font-bold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ==================== 4. VOUCHERS ==================== */}
      {subTab === "vouchers" && (
        <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-12">
          <form
            onSubmit={handleSaveVoucher}
            className="space-y-[12px] rounded-[20px] border border-[#ebebef] bg-white p-[20px] shadow-sm lg:col-span-5"
          >
            <h3 className="text-[16px] font-black text-[#121417]">
              {editingVoucher
                ? `Edit Voucher: ${editingVoucher.code}`
                : "Create Promo Voucher"}
            </h3>

            <div className="grid grid-cols-2 gap-[10px]">
              <label className="text-[12px] font-bold text-[#454c57]">
                Code *
                <input
                  type="text"
                  placeholder="ILLITONE10"
                  value={vCode}
                  onChange={(e) => setVCode(e.target.value)}
                  className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] font-mono text-[13px] uppercase"
                />
              </label>
              <label className="text-[12px] font-bold text-[#454c57]">
                Scope (Artist)
                <select
                  value={vFandomId}
                  onChange={(e) => setVFandomId(e.target.value)}
                  className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                >
                  <option value="">All Communities (Global)</option>
                  {fandoms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-[12px] font-bold text-[#454c57]">
              Description
              <input
                type="text"
                placeholder="10% off official merch orders above $30"
                value={vDesc}
                onChange={(e) => setVDesc(e.target.value)}
                className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
              />
            </label>

            <div className="grid grid-cols-3 gap-[10px]">
              <label className="text-[12px] font-bold text-[#454c57]">
                Type
                <select
                  value={vDiscountType}
                  onChange={(e) =>
                    setVDiscountType(
                      e.target.value === "FIXED" ? "FIXED" : "PERCENT"
                    )
                  }
                  className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[8px] py-[7px] text-[13px]"
                >
                  <option value="PERCENT">PERCENT (%)</option>
                  <option value="FIXED">FIXED (cents)</option>
                </select>
              </label>
              <label className="text-[12px] font-bold text-[#454c57]">
                Value {vDiscountType === "PERCENT" ? "(%)" : "(cents)"}
                <input
                  type="number"
                  min={1}
                  value={vDiscountValue}
                  onChange={(e) => setVDiscountValue(e.target.value)}
                  className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                />
              </label>
              <label className="text-[12px] font-bold text-[#454c57]">
                Max Cap (cents)
                <input
                  type="number"
                  placeholder="Optional"
                  value={vMaxDiscount}
                  onChange={(e) => setVMaxDiscount(e.target.value)}
                  className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-[10px]">
              <label className="text-[12px] font-bold text-[#454c57]">
                Min Order (cents)
                <input
                  type="number"
                  min={0}
                  value={vMinOrder}
                  onChange={(e) => setVMinOrder(e.target.value)}
                  className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                />
              </label>
              <label className="text-[12px] font-bold text-[#454c57]">
                Total Limit
                <input
                  type="number"
                  placeholder="Unlimited"
                  value={vTotalLimit}
                  onChange={(e) => setVTotalLimit(e.target.value)}
                  className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                />
              </label>
              <label className="text-[12px] font-bold text-[#454c57]">
                Per User Limit
                <input
                  type="number"
                  min={1}
                  value={vUserLimit}
                  onChange={(e) => setVUserLimit(e.target.value)}
                  className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-[10px]">
              <label className="text-[12px] font-bold text-[#454c57]">
                Start At
                <input
                  type="datetime-local"
                  value={vStartAt}
                  onChange={(e) => setVStartAt(e.target.value)}
                  className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[8px] py-[6px] text-[12px]"
                />
              </label>
              <label className="text-[12px] font-bold text-[#454c57]">
                End At
                <input
                  type="datetime-local"
                  value={vEndAt}
                  onChange={(e) => setVEndAt(e.target.value)}
                  className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[8px] py-[6px] text-[12px]"
                />
              </label>
            </div>

            <label className="flex items-center gap-[8px] text-[12.5px] font-bold text-[#343a44]">
              <input
                type="checkbox"
                checked={vActive}
                onChange={(e) => setVActive(e.target.checked)}
              />
              Voucher is active
            </label>

            <div className="flex gap-[8px] pt-[4px]">
              <button
                type="submit"
                disabled={savingVoucher}
                className="rounded-full bg-[#00cbd5] px-[18px] py-[8px] text-[13px] font-extrabold text-white hover:bg-[#00b5bf] disabled:opacity-50"
              >
                {savingVoucher
                  ? "Saving..."
                  : editingVoucher
                  ? "Update Voucher"
                  : "Create Voucher"}
              </button>
              {editingVoucher && (
                <button
                  type="button"
                  onClick={resetVoucherForm}
                  className="rounded-full border border-[#d6dce5] px-[14px] py-[8px] text-[13px] font-bold text-[#454c57]"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <section className="rounded-[20px] border border-[#ebebef] bg-white p-[20px] shadow-sm lg:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-black text-[#121417]">
                All Vouchers ({vouchers.length})
              </h3>
              <button
                type="button"
                onClick={() => void loadVouchers()}
                className="rounded-full border border-[#d6dce5] px-[12px] py-[5px] text-[12px] font-bold"
              >
                Refresh
              </button>
            </div>

            {loadingVouchers ? (
              <p className="mt-[16px] text-[13px] text-[#747b88]">
                Loading vouchers...
              </p>
            ) : (
              <div className="mt-[14px] space-y-[10px]">
                {vouchers.map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-wrap items-center justify-between gap-[10px] rounded-[14px] border border-[#eceef2] p-[14px]"
                  >
                    <div>
                      <div className="flex items-center gap-[8px]">
                        <span className="font-mono text-[14px] font-black text-[#121417]">
                          {v.code}
                        </span>
                        <span className="rounded-full bg-[#eefbfd] px-[9px] py-[2px] text-[11px] font-extrabold text-[#008d95]">
                          {v.discountType === "PERCENT"
                            ? `${v.discountValue}% OFF`
                            : `${formatUsdCents(v.discountValue)} OFF`}
                        </span>
                        {v.fandomName && (
                          <span className="rounded-full bg-[#f2f4f7] px-[8px] py-[2px] text-[11px] font-bold text-[#454c57]">
                            {v.fandomName}
                          </span>
                        )}
                      </div>
                      <p className="mt-[3px] text-[12px] text-[#6f7682]">
                        {v.description || "No description"} &bull; Min{" "}
                        {formatUsdCents(v.minOrderValue ?? 0)} &bull; Used{" "}
                        {v.usedCount ?? 0}
                        {v.totalUsageLimit ? `/${v.totalUsageLimit}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-[6px]">
                      <button
                        type="button"
                        onClick={() => void handleToggleVoucher(v)}
                        className={`rounded-full px-[10px] py-[4px] text-[11.5px] font-extrabold ${
                          v.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {v.isActive ? "Active" : "Paused"}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditVoucher(v)}
                        className="rounded-full border border-[#d6dce5] px-[10px] py-[4px] text-[11.5px] font-bold text-[#121417]"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
                {vouchers.length === 0 && (
                  <p className="py-[20px] text-center text-[13px] text-[#747b88]">
                    No vouchers created yet.
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== 5. REVIEWS MODERATION ==================== */}
      {subTab === "reviews" && (
        <section className="rounded-[20px] border border-[#ebebef] bg-white p-[20px] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-[10px]">
            <div className="flex flex-wrap items-center gap-[8px]">
              <select
                value={reviewVisFilter}
                onChange={(e) => {
                  setReviewVisFilter(
                    e.target.value as "" | "false" | "true"
                  );
                  setReviewPageNum(0);
                }}
                className="rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
              >
                <option value="">All Reviews</option>
                <option value="false">Visible Only</option>
                <option value="true">Hidden Only</option>
              </select>
              <input
                type="number"
                placeholder="Filter by Product ID"
                value={reviewProdIdFilter}
                onChange={(e) => {
                  setReviewProdIdFilter(e.target.value);
                  setReviewPageNum(0);
                }}
                className="w-[180px] rounded-[10px] border border-[#dfe3ea] px-[12px] py-[7px] text-[13px]"
              />
            </div>
            <button
              type="button"
              onClick={() => void loadReviews(reviewPageNum)}
              className="rounded-full border border-[#d6dce5] px-[14px] py-[6px] text-[12.5px] font-bold"
            >
              Refresh
            </button>
          </div>

          {loadingReviews && !reviewsPage ? (
            <p className="mt-[16px] text-[13px] text-[#747b88]">
              Loading reviews...
            </p>
          ) : (
            <div className="mt-[16px] space-y-[10px]">
              {(reviewsPage?.content || []).map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-wrap items-start justify-between gap-[12px] rounded-[14px] border border-[#eceef2] p-[14px]"
                >
                  <div className="max-w-[740px] space-y-[4px]">
                    <div className="flex flex-wrap items-center gap-[8px]">
                      <span className="text-[13.5px] font-black text-[#121417]">
                        {rev.productName || `Product #${rev.productId}`}
                      </span>
                      <span className="rounded-full bg-amber-50 px-[8px] py-[2px] text-[11px] font-extrabold text-amber-700">
                        {rev.rating} / 5 Stars
                      </span>
                      <span
                        className={`rounded-full px-[8px] py-[2px] text-[11px] font-extrabold ${
                          rev.isHidden
                            ? "bg-rose-50 text-rose-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {rev.isHidden ? "Hidden" : "Visible"}
                      </span>
                    </div>
                    <p className="text-[12.5px] font-semibold text-[#454c57]">
                      By {rev.userName || `User #${rev.userId}`} &bull;{" "}
                      {formatDateTime(rev.createdAt)}
                    </p>
                    {rev.content && (
                      <p className="text-[13px] text-[#1c2026]">{rev.content}</p>
                    )}
                    {rev.images && rev.images.length > 0 && (
                      <div className="flex flex-wrap gap-[6px] pt-[4px]">
                        {rev.images.map((url, idx) => (
                          <img
                            key={`${rev.id}-img-${idx}`}
                            src={url}
                            alt="Review attachment"
                            className="h-[48px] w-[48px] rounded-[8px] border border-[#eceef2] object-cover"
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={togglingReviewId === rev.id}
                    onClick={() => void handleToggleReviewVisibility(rev)}
                    className={`rounded-full px-[14px] py-[6px] text-[12px] font-extrabold disabled:opacity-50 ${
                      rev.isHidden
                        ? "bg-emerald-600 text-white"
                        : "border border-rose-200 text-rose-600 hover:bg-rose-50"
                    }`}
                  >
                    {rev.isHidden ? "Unhide Review" : "Hide Review"}
                  </button>
                </div>
              ))}

              {reviewsPage?.content.length === 0 && (
                <p className="py-[24px] text-center text-[13px] text-[#747b88]">
                  No reviews found.
                </p>
              )}

              {reviewsPage && reviewsPage.totalPages > 1 && (
                <div className="flex items-center justify-between pt-[8px]">
                  <span className="text-[12.5px] text-[#747b88]">
                    Page {reviewsPage.page + 1} of {reviewsPage.totalPages} (
                    {reviewsPage.totalElements} reviews)
                  </span>
                  <div className="flex gap-[8px]">
                    <button
                      type="button"
                      disabled={reviewsPage.page === 0}
                      onClick={() =>
                        setReviewPageNum((p) => Math.max(0, p - 1))
                      }
                      className="rounded-full border border-[#d6dce5] px-[12px] py-[5px] text-[12px] font-bold disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={reviewsPage.last}
                      onClick={() => setReviewPageNum((p) => p + 1)}
                      className="rounded-full border border-[#d6dce5] px-[12px] py-[5px] text-[12px] font-bold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ==================== PRODUCT & SKU MODAL ==================== */}
      {productModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Manage Shop Product and SKUs"
          className="fixed inset-0 z-[180] flex items-center justify-center bg-black/55 p-[16px]"
          onClick={() => setProductModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-[920px] overflow-y-auto rounded-[22px] bg-white p-[24px] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#eceef2] pb-[12px]">
              <h3 className="text-[18px] font-black text-[#121417]">
                {editingProduct
                  ? `Edit Product #${editingProduct.id}: ${editingProduct.name}`
                  : "Create New Shop Product"}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="rounded-full bg-[#f2f4f7] px-[12px] py-[5px] text-[12px] font-extrabold text-[#454c57]"
              >
                Close
              </button>
            </div>

            {loadingProductDetail ? (
              <p className="py-[32px] text-center text-[13px] text-[#747b88]">
                Loading product details & SKUs...
              </p>
            ) : (
              <div className="mt-[16px] space-y-[22px]">
                {/* Product Form */}
                <form onSubmit={handleSaveProduct} className="space-y-[12px]">
                  <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-2">
                    <label className="text-[12px] font-bold text-[#454c57]">
                      Product Name *
                      <input
                        type="text"
                        value={pName}
                        onChange={(e) => setPName(e.target.value)}
                        className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                      />
                    </label>
                    <label className="text-[12px] font-bold text-[#454c57]">
                      Slug (optional)
                      <input
                        type="text"
                        value={pSlug}
                        onChange={(e) => setPSlug(e.target.value)}
                        className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] font-mono text-[13px]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-4">
                    <label className="text-[12px] font-bold text-[#454c57]">
                      Artist / Community
                      <select
                        value={pFandomId}
                        onChange={(e) => setPFandomId(e.target.value)}
                        className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                      >
                        <option value="">Global Store</option>
                        {fandoms.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="text-[12px] font-bold text-[#454c57]">
                      Base Price (cents: {formatUsdCents(Number(pBasePrice) || 0)})
                      <input
                        type="number"
                        min={0}
                        value={pBasePrice}
                        onChange={(e) => setPBasePrice(e.target.value)}
                        className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                      />
                    </label>

                    <label className="text-[12px] font-bold text-[#454c57]">
                      Sale Type
                      <select
                        value={pSaleType}
                        onChange={(e) => setPSaleType(e.target.value)}
                        className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                      >
                        {SALE_TYPE_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="text-[12px] font-bold text-[#454c57]">
                      Max Per Order
                      <input
                        type="number"
                        min={1}
                        value={pMaxPerOrder}
                        onChange={(e) => setPMaxPerOrder(e.target.value)}
                        className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                      />
                    </label>
                  </div>

                  {pSaleType === "PREORDER" && (
                    <label className="block max-w-[280px] text-[12px] font-bold text-[#454c57]">
                      Pre-order Release Date
                      <input
                        type="datetime-local"
                        value={pPreorderAt}
                        onChange={(e) => setPPreorderAt(e.target.value)}
                        className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                      />
                    </label>
                  )}

                  <div>
                    <p className="text-[12px] font-bold text-[#454c57]">
                      Categories
                    </p>
                    <div className="mt-[6px] flex flex-wrap gap-[8px]">
                      {categories.map((cat) => {
                        const checked = pCategoryIds.includes(cat.id);
                        return (
                          <label
                            key={cat.id}
                            className={`flex cursor-pointer items-center gap-[6px] rounded-full border px-[12px] py-[4px] text-[12px] font-bold ${
                              checked
                                ? "border-[#00cbd5] bg-[#eefbfd] text-[#008d95]"
                                : "border-[#dfe3ea] text-[#454c57]"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setPCategoryIds((prev) =>
                                  prev.includes(cat.id)
                                    ? prev.filter((id) => id !== cat.id)
                                    : [...prev, cat.id]
                                )
                              }
                            />
                            {cat.name}
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-2">
                    <label className="text-[12px] font-bold text-[#454c57]">
                      Thumbnail URL
                      <input
                        type="text"
                        value={pThumbnailUrl}
                        onChange={(e) => setPThumbnailUrl(e.target.value)}
                        className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                      />
                    </label>
                    <label className="text-[12px] font-bold text-[#454c57]">
                      Badges (comma-separated)
                      <input
                        type="text"
                        placeholder="OFFICIAL, POB, NEW"
                        value={pBadgesText}
                        onChange={(e) => setPBadgesText(e.target.value)}
                        className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[13px]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-2">
                    <label className="text-[12px] font-bold text-[#454c57]">
                      Gallery URLs (newline or comma-separated)
                      <textarea
                        rows={2}
                        value={pGalleryText}
                        onChange={(e) => setPGalleryText(e.target.value)}
                        className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[12.5px]"
                      />
                    </label>
                    <label className="text-[12px] font-bold text-[#454c57]">
                      Description
                      <textarea
                        rows={2}
                        value={pDescription}
                        onChange={(e) => setPDescription(e.target.value)}
                        className="mt-[4px] w-full rounded-[10px] border border-[#dfe3ea] px-[10px] py-[7px] text-[12.5px]"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-[10px]">
                    <label className="flex items-center gap-[8px] text-[12.5px] font-bold text-[#343a44]">
                      <input
                        type="checkbox"
                        checked={pPublished}
                        onChange={(e) => setPPublished(e.target.checked)}
                      />
                      Published in Shop
                    </label>

                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="rounded-full bg-[#121417] px-[20px] py-[8px] text-[13px] font-extrabold text-white hover:bg-[#2a2f37] disabled:opacity-50"
                    >
                      {savingProduct
                        ? "Saving Product..."
                        : editingProduct
                        ? "Update Product Info"
                        : "Create Product"}
                    </button>
                  </div>
                </form>

                {/* Options & SKUs Management (Available once product exists) */}
                {editingProduct && (
                  <div className="space-y-[16px] border-t border-[#eceef2] pt-[16px]">
                    {/* Options */}
                    <div className="rounded-[14px] bg-[#f8f9fb] p-[14px]">
                      <h4 className="text-[14px] font-black text-[#121417]">
                        Variant Options ({editingProduct.options.length})
                      </h4>
                      <div className="mt-[8px] flex flex-wrap gap-[8px]">
                        {editingProduct.options.map((opt) => (
                          <div
                            key={opt.id}
                            className="flex items-center gap-[8px] rounded-[10px] border border-[#dfe3ea] bg-white px-[10px] py-[6px] text-[12px]"
                          >
                            <span>
                              <strong>{opt.name}:</strong>{" "}
                              {opt.values.map((v) => v.value).join(", ")}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleDeleteOption(opt.id)}
                              className="font-bold text-rose-600"
                            >
                              &times;
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="mt-[10px] flex flex-wrap gap-[8px]">
                        <input
                          type="text"
                          placeholder="Option name (e.g. Version)"
                          value={newOptName}
                          onChange={(e) => setNewOptName(e.target.value)}
                          className="w-[180px] rounded-[9px] border border-[#dfe3ea] bg-white px-[10px] py-[6px] text-[12.5px]"
                        />
                        <input
                          type="text"
                          placeholder="Values comma-separated (e.g. Ver A, Ver B)"
                          value={newOptValues}
                          onChange={(e) => setNewOptValues(e.target.value)}
                          className="min-w-[240px] flex-1 rounded-[9px] border border-[#dfe3ea] bg-white px-[10px] py-[6px] text-[12.5px]"
                        />
                        <button
                          type="button"
                          disabled={savingOption}
                          onClick={() => void handleAddOption()}
                          className="rounded-full bg-[#121417] px-[14px] py-[6px] text-[12px] font-extrabold text-white disabled:opacity-50"
                        >
                          {savingOption ? "Adding..." : "+ Add Option"}
                        </button>
                      </div>
                    </div>

                    {/* SKUs */}
                    <div className="rounded-[14px] border border-[#e3e7ee] p-[14px]">
                      <h4 className="text-[14px] font-black text-[#121417]">
                        SKUs & Inventory ({editingProduct.skus.length})
                      </h4>

                      <div className="mt-[10px] space-y-[8px]">
                        {editingProduct.skus.map((sku) => (
                          <div
                            key={sku.id}
                            className="flex flex-wrap items-center justify-between gap-[10px] rounded-[10px] bg-[#f8f9fb] px-[12px] py-[8px] text-[12.5px]"
                          >
                            <div>
                              <span className="font-mono font-black text-[#121417]">
                                {sku.code}
                              </span>{" "}
                              &bull;{" "}
                              <strong>{formatUsdCents(sku.price)}</strong> &bull;
                              Stock: <strong>{sku.stock}</strong>
                              {Object.keys(sku.attributeCombination || {})
                                .length > 0 && (
                                <span className="ml-[8px] text-[#6f7682]">
                                  (
                                  {formatAttrsInput(sku.attributeCombination)})
                                </span>
                              )}
                              {sku.isActive === false && (
                                <span className="ml-[8px] rounded bg-rose-100 px-[6px] py-[1px] text-[10.5px] font-bold text-rose-700">
                                  INACTIVE
                                </span>
                              )}
                            </div>
                            <div className="flex gap-[6px]">
                              <button
                                type="button"
                                onClick={() => startEditSku(sku)}
                                className="rounded-full border border-[#d6dce5] bg-white px-[10px] py-[3px] text-[11.5px] font-bold"
                              >
                                Edit
                              </button>
                              {sku.isActive !== false && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeactivateSku(sku)}
                                  className="rounded-full border border-rose-200 bg-white px-[10px] py-[3px] text-[11.5px] font-bold text-rose-600"
                                >
                                  Deactivate
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Add / Edit SKU Form */}
                      <div className="mt-[12px] grid grid-cols-1 gap-[8px] border-t border-[#eceef2] pt-[12px] sm:grid-cols-6">
                        <input
                          type="text"
                          placeholder="SKU Code *"
                          value={skuCode}
                          onChange={(e) => setSkuCode(e.target.value)}
                          className="rounded-[9px] border border-[#dfe3ea] px-[9px] py-[6px] font-mono text-[12px] sm:col-span-2"
                        />
                        <input
                          type="number"
                          placeholder="Price (cents)"
                          value={skuPrice}
                          onChange={(e) => setSkuPrice(e.target.value)}
                          className="rounded-[9px] border border-[#dfe3ea] px-[9px] py-[6px] text-[12px]"
                        />
                        <input
                          type="number"
                          placeholder="Stock"
                          value={skuStock}
                          onChange={(e) => setSkuStock(e.target.value)}
                          className="rounded-[9px] border border-[#dfe3ea] px-[9px] py-[6px] text-[12px]"
                        />
                        <input
                          type="text"
                          placeholder="Attrs (Ver=A, Size=M)"
                          value={skuAttrsText}
                          onChange={(e) => setSkuAttrsText(e.target.value)}
                          className="rounded-[9px] border border-[#dfe3ea] px-[9px] py-[6px] text-[12px] sm:col-span-2"
                        />
                        <input
                          type="text"
                          placeholder="SKU Image URL (optional)"
                          value={skuImageUrl}
                          onChange={(e) => setSkuImageUrl(e.target.value)}
                          className="rounded-[9px] border border-[#dfe3ea] px-[9px] py-[6px] text-[12px] sm:col-span-3"
                        />
                        <label className="flex items-center gap-[6px] text-[12px] font-bold text-[#343a44]">
                          <input
                            type="checkbox"
                            checked={skuActive}
                            onChange={(e) => setSkuActive(e.target.checked)}
                          />
                          Active
                        </label>
                        <div className="flex justify-end gap-[6px] sm:col-span-2">
                          {editingSkuId && (
                            <button
                              type="button"
                              onClick={resetSkuForm}
                              className="rounded-full border border-[#d6dce5] px-[12px] py-[6px] text-[12px] font-bold"
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={savingSku}
                            onClick={() => void handleSaveSku()}
                            className="rounded-full bg-[#00cbd5] px-[14px] py-[6px] text-[12px] font-extrabold text-white disabled:opacity-50"
                          >
                            {savingSku
                              ? "Saving..."
                              : editingSkuId
                              ? "Update SKU"
                              : "+ Add SKU"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
