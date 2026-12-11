import {
  API_BASE_URL,
  ApiError,
  getStoredTokens,
  refreshAccessToken,
  type ApiResponse,
  type PageResponse,
} from "@/lib/api";

// ==================== HELPERS ====================

export function formatUsdCents(cents?: number | null): string {
  const safe = typeof cents === "number" && Number.isFinite(cents) ? cents : 0;
  return `$${(safe / 100).toFixed(2)}`;
}

export function generateIdempotencyKey(prefix = "wev"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      sp.set(k, String(v));
    }
  }
  const q = sp.toString();
  return q ? `?${q}` : "";
}

async function parseShopResponse<T>(res: Response): Promise<T> {
  let json: ApiResponse<T> | null = null;
  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    // Non-JSON response
  }

  if (!res.ok || (json && json.success === false)) {
    const msg =
      json?.message ||
      (res.status === 429
        ? "Too many requests. Please wait a moment and try again."
        : `Request failed (${res.status})`);
    throw new ApiError(msg, res.status);
  }

  const data = json ? json.data : (undefined as unknown as T);
  if (
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    Array.isArray((data as unknown as Record<string, unknown>).items) &&
    !Array.isArray((data as unknown as Record<string, unknown>).content)
  ) {
    (data as unknown as Record<string, unknown>).content = (
      data as unknown as Record<string, unknown>
    ).items;
  }
  return data;
}

async function shopRequest<T>(
  path: string,
  options: RequestInit = {},
  allowRetry = true
): Promise<T> {
  const tokens = getStoredTokens();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (tokens?.accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${tokens.accessToken}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && allowRetry && tokens?.accessToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed?.accessToken) {
      const retryHeaders = new Headers(options.headers || {});
      if (!(options.body instanceof FormData) && !retryHeaders.has("Content-Type")) {
        retryHeaders.set("Content-Type", "application/json");
      }
      retryHeaders.set("Authorization", `Bearer ${refreshed.accessToken}`);
      const retryRes = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: retryHeaders,
      });
      return parseShopResponse<T>(retryRes);
    }
  }

  return parseShopResponse<T>(res);
}

// ==================== DTO INTERFACES ====================

export interface CategoryDto {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  displayOrder?: number | null;
  isActive?: boolean | null;
}

export interface ProductValueDto {
  id: number;
  value: string;
  image?: string | null;
  displayOrder?: number | null;
}

export interface ProductOptionDto {
  id: number;
  name: string;
  position?: number | null;
  values: ProductValueDto[];
}

export interface ProductSkuDto {
  id: number;
  code: string;
  price: number;
  stock: number;
  attributeCombination: Record<string, string>;
  imageUrl?: string | null;
  isActive?: boolean | null;
}

export interface ProductSummaryDto {
  id: number;
  name: string;
  slug: string;
  fandomId?: number | null;
  fandomName?: string | null;
  fandomSlug?: string | null;
  basePrice: number;
  minSkuPrice?: number | null;
  maxSkuPrice?: number | null;
  totalStock: number;
  inStock: boolean;
  thumbnailUrl?: string | null;
  saleType: string;
  badges: string[];
  maxPerOrder?: number | null;
  preorderReleaseAt?: string | null;
  avgRating?: number | null;
  reviewCount?: number | null;
  soldCount?: number | null;
  isPublished?: boolean | null;
  categories: CategoryDto[];
  defaultSkuId?: number | null;
  skuCount: number;
}

export interface ProductDetailDto {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  fandomId?: number | null;
  fandomName?: string | null;
  fandomSlug?: string | null;
  basePrice: number;
  minSkuPrice?: number | null;
  maxSkuPrice?: number | null;
  totalStock: number;
  inStock: boolean;
  thumbnailUrl?: string | null;
  galleryUrls: string[];
  saleType: string;
  badges: string[];
  maxPerOrder?: number | null;
  preorderReleaseAt?: string | null;
  avgRating?: number | null;
  reviewCount?: number | null;
  soldCount?: number | null;
  isPublished?: boolean | null;
  categories: CategoryDto[];
  options: ProductOptionDto[];
  skus: ProductSkuDto[];
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ReviewDto {
  id: number;
  productId: number;
  productName?: string | null;
  orderItemId?: number | null;
  userId?: number | null;
  userName?: string | null;
  userAvatar?: string | null;
  rating: number;
  content?: string | null;
  images: string[];
  isHidden?: boolean | null;
  skuAttributesSnapshot?: Record<string, string> | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface VoucherDto {
  id: number;
  code: string;
  description?: string | null;
  fandomId?: number | null;
  fandomName?: string | null;
  discountType: string;
  discountValue: number;
  maxDiscountAmount?: number | null;
  minOrderValue?: number | null;
  totalUsageLimit?: number | null;
  usedCount?: number | null;
  userUsageLimit?: number | null;
  startAt?: string | null;
  endAt?: string | null;
  isActive?: boolean | null;
}

export interface CartItemDto {
  id: number;
  skuId: number;
  productId: number;
  productName: string;
  productSlug: string;
  fandomId?: number | null;
  fandomName?: string | null;
  skuCode: string;
  attributeCombination: Record<string, string>;
  thumbnailUrl?: string | null;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  stock: number;
  maxPerOrder?: number | null;
  saleType?: string | null;
  available: boolean;
  unavailableReason?: string | null;
}

export interface CartDto {
  userId: number;
  items: CartItemDto[];
  totalQuantity: number;
  subtotal: number;
  estimatedShippingFee: number;
  freeShippingThresholdCents: number;
  updatedAt?: string | null;
}

export interface AddCartItemInput {
  skuId: number;
  quantity: number;
}

export interface VoucherPreviewDto {
  subtotal: number;
  eligibleSubtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  requiredJelly: number;
  voucherApplied: boolean;
  voucherCode?: string | null;
  message?: string | null;
}

export interface OrderItemDto {
  id: number;
  skuId?: number | null;
  productId?: number | null;
  productName: string;
  skuCode?: string | null;
  skuAttributesSnapshot?: Record<string, string> | null;
  thumbnailUrl?: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  reviewed: boolean;
}

export interface OrderDto {
  id: number;
  orderCode: string;
  userId: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  jellyAmount?: number | null;
  voucherCode?: string | null;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  trackingNumber?: string | null;
  note?: string | null;
  cancelReason?: string | null;
  expiresAt?: string | null;
  paidAt?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  items: OrderItemDto[];
}

export interface CreateOrderInput {
  idempotencyKey?: string;
  paymentMethod?: string;
  voucherCode?: string;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note?: string;
  items?: AddCartItemInput[];
}

export interface CreateReviewInput {
  rating: number;
  content?: string;
  images?: string[];
}

export interface ShopAnalyticsOverviewDto {
  totalRevenueCents: number;
  totalOrders: number;
  orderCountsByStatus: Record<string, number>;
  topSellingProducts: Array<{
    productId: number;
    name: string;
    slug: string;
    basePrice: number;
    soldCount: number;
    thumbnailUrl?: string | null;
  }>;
  lowStockSkus: Array<{
    skuId: number;
    productId: number;
    productName: string;
    skuCode: string;
    stock: number;
    price: number;
  }>;
}

export interface WalletDto {
  id: number;
  userId: number;
  balance: number;
  jellyRateCents: number;
  updatedAt?: string | null;
}

export interface JellyPackDto {
  packId: string;
  name: string;
  jellyAmount: number;
  bonusJelly: number;
  totalJelly: number;
  priceCents: number;
  badge?: string | null;
}

export interface TransactionDto {
  id: number;
  type: string;
  status: string;
  amount: number;
  signedAmount: number;
  balanceAfter?: number | null;
  gatewayName?: string | null;
  externalTransactionId?: string | null;
  referenceType?: string | null;
  referenceId?: number | null;
  paymentContent?: string | null;
  createdAt?: string | null;
}

export interface TopupResponseDto {
  wallet: WalletDto;
  transaction: TransactionDto;
}

export interface TopupInput {
  packId: string;
  gatewayName?: string;
  idempotencyKey?: string;
}

export interface AdminCategoryInput {
  name: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface AdminProductInput {
  name: string;
  slug?: string;
  fandomId?: number | null;
  categoryIds?: number[];
  description?: string;
  basePrice: number;
  thumbnailUrl?: string;
  galleryUrls?: string[];
  saleType?: string;
  badges?: string[];
  maxPerOrder?: number;
  preorderReleaseAt?: string | null;
  isPublished?: boolean;
}

export interface AdminProductOptionInput {
  name: string;
  position?: number;
  values?: Array<{
    value: string;
    image?: string;
    displayOrder?: number;
  }>;
}

export interface AdminProductSkuInput {
  code: string;
  price: number;
  stock: number;
  attributeCombination?: Record<string, string>;
  imageUrl?: string;
  isActive?: boolean;
}

export interface AdminUpdateOrderStatusInput {
  status: string;
  trackingNumber?: string;
  cancelReason?: string;
}

export interface AdminVoucherInput {
  code: string;
  description?: string;
  fandomId?: number | null;
  discountType: string;
  discountValue: number;
  maxDiscountAmount?: number | null;
  minOrderValue?: number;
  totalUsageLimit?: number | null;
  userUsageLimit?: number | null;
  startAt?: string | null;
  endAt?: string | null;
  isActive?: boolean;
}

// ==================== API CLIENTS ====================

export const shopCatalogApi = {
  listCategories() {
    return shopRequest<CategoryDto[]>("/shop/categories");
  },

  listProducts(
    params: {
      fandomSlug?: string;
      fandomId?: number;
      categoryId?: number;
      saleType?: string;
      q?: string;
      inStock?: boolean;
      sort?: string;
      page?: number;
      size?: number;
    } = {}
  ) {
    return shopRequest<PageResponse<ProductSummaryDto>>(
      `/shop/products${buildQuery(params)}`
    );
  },

  getProductDetail(idOrSlug: string | number) {
    return shopRequest<ProductDetailDto>(
      `/shop/products/${encodeURIComponent(String(idOrSlug))}`
    );
  },

  listProductReviews(
    productId: number,
    params: { rating?: number; page?: number; size?: number } = {}
  ) {
    return shopRequest<PageResponse<ReviewDto>>(
      `/shop/products/${productId}/reviews${buildQuery(params)}`
    );
  },

  listPublicVouchers(fandomId?: number) {
    return shopRequest<VoucherDto[]>(
      `/shop/vouchers/public${buildQuery({ fandomId })}`
    );
  },
};

export const shopCartApi = {
  getMyCart() {
    return shopRequest<CartDto>("/shop/cart");
  },

  addItem(input: AddCartItemInput) {
    return shopRequest<CartDto>("/shop/cart/items", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  updateItem(itemId: number, quantity: number) {
    return shopRequest<CartDto>(`/shop/cart/items/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    });
  },

  removeItem(itemId: number) {
    return shopRequest<CartDto>(`/shop/cart/items/${itemId}`, {
      method: "DELETE",
    });
  },

  clearCart() {
    return shopRequest<CartDto>("/shop/cart", {
      method: "DELETE",
    });
  },

  mergeGuestCart(items: AddCartItemInput[]) {
    return shopRequest<CartDto>("/shop/cart/merge", {
      method: "POST",
      body: JSON.stringify({ items }),
    });
  },
};

export const shopOrderApi = {
  previewVoucher(input: { voucherCode?: string; items?: AddCartItemInput[] }) {
    return shopRequest<VoucherPreviewDto>("/shop/vouchers/preview", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  createOrder(input: CreateOrderInput) {
    const idempotencyKey = input.idempotencyKey || generateIdempotencyKey("ord");
    return shopRequest<OrderDto>("/shop/orders", {
      method: "POST",
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ ...input, idempotencyKey }),
    });
  },

  getMyOrders(params: { status?: string; page?: number; size?: number } = {}) {
    return shopRequest<PageResponse<OrderDto>>(
      `/shop/orders/me${buildQuery(params)}`
    );
  },

  getMyOrderDetail(orderId: number) {
    return shopRequest<OrderDto>(`/shop/orders/${orderId}`);
  },

  payOrder(orderId: number, paymentMethod = "WALLET_JELLY") {
    return shopRequest<OrderDto>(`/shop/orders/${orderId}/pay`, {
      method: "POST",
      body: JSON.stringify({ paymentMethod }),
    });
  },

  cancelOrder(orderId: number, reason?: string) {
    return shopRequest<OrderDto>(`/shop/orders/${orderId}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason: reason || "Cancelled by customer" }),
    });
  },

  confirmDelivery(orderId: number) {
    return shopRequest<OrderDto>(`/shop/orders/${orderId}/confirm-delivery`, {
      method: "POST",
    });
  },

  createReview(orderId: number, orderItemId: number, input: CreateReviewInput) {
    return shopRequest<ReviewDto>(
      `/shop/orders/${orderId}/items/${orderItemId}/review`,
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    );
  },
};

export const walletApi = {
  getMyWallet() {
    return shopRequest<WalletDto>("/wallet/me");
  },

  getOfficialPacks() {
    return shopRequest<JellyPackDto[]>("/wallet/packs");
  },

  topup(input: TopupInput) {
    const idempotencyKey = input.idempotencyKey || generateIdempotencyKey("topup");
    return shopRequest<TopupResponseDto>("/wallet/topup", {
      method: "POST",
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        packId: input.packId,
        gatewayName: input.gatewayName || "SANDBOX",
        idempotencyKey,
      }),
    });
  },

  getMyTransactions(params: { type?: string; page?: number; size?: number } = {}) {
    return shopRequest<PageResponse<TransactionDto>>(
      `/wallet/transactions${buildQuery(params)}`
    );
  },
};

export interface PaymentConfigDto {
  stripeEnabled: boolean;
  currency: string;
}

export interface StripeCheckoutSessionDto {
  sessionId: string;
  checkoutUrl: string;
  status: string;
  referenceType: string;
  referenceId?: number | null;
  packId?: string | null;
  amountCents: number;
  currency: string;
  expiresAt?: string | null;
}

export interface StripeVerifySessionDto {
  sessionId: string;
  attemptStatus: string;
  stripePaymentStatus: string;
  referenceType: string;
  referenceId?: number | null;
  packId?: string | null;
  completed: boolean;
}

export const paymentApi = {
  getConfig() {
    return shopRequest<PaymentConfigDto>("/payments/config");
  },

  createOrderStripeSession(orderId: number, idempotencyKey?: string) {
    const key = idempotencyKey || generateIdempotencyKey("stripe-ord");
    return shopRequest<StripeCheckoutSessionDto>(
      `/payments/stripe/orders/${orderId}/checkout-session`,
      {
        method: "POST",
        headers: {
          "Idempotency-Key": key,
        },
      }
    );
  },

  createWalletStripeSession(packId: string, idempotencyKey?: string) {
    const key = idempotencyKey || generateIdempotencyKey("stripe-topup");
    return shopRequest<StripeCheckoutSessionDto>(
      "/payments/stripe/wallet/topup-session",
      {
        method: "POST",
        headers: {
          "Idempotency-Key": key,
        },
        body: JSON.stringify({
          packId,
          idempotencyKey: key,
        }),
      }
    );
  },

  verifyStripeSession(sessionId: string) {
    return shopRequest<StripeVerifySessionDto>(
      `/payments/stripe/sessions/${encodeURIComponent(sessionId)}/verify`,
      {
        method: "POST",
      }
    );
  },
};

export const adminShopApi = {
  listCategories() {
    return shopRequest<CategoryDto[]>("/admin/shop/categories");
  },
  createCategory(input: AdminCategoryInput) {
    return shopRequest<CategoryDto>("/admin/shop/categories", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  updateCategory(categoryId: number, input: AdminCategoryInput) {
    return shopRequest<CategoryDto>(`/admin/shop/categories/${categoryId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },
  deleteCategory(categoryId: number) {
    return shopRequest<void>(`/admin/shop/categories/${categoryId}`, {
      method: "DELETE",
    });
  },

  listProducts(
    params: {
      fandomId?: number;
      isPublished?: boolean;
      q?: string;
      page?: number;
      size?: number;
    } = {}
  ) {
    return shopRequest<PageResponse<ProductSummaryDto>>(
      `/admin/shop/products${buildQuery(params)}`
    );
  },
  getProductDetail(productId: number) {
    return shopRequest<ProductDetailDto>(`/admin/shop/products/${productId}`);
  },
  createProduct(input: AdminProductInput) {
    return shopRequest<ProductDetailDto>("/admin/shop/products", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  updateProduct(productId: number, input: AdminProductInput) {
    return shopRequest<ProductDetailDto>(`/admin/shop/products/${productId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },
  updatePublishStatus(productId: number, isPublished: boolean) {
    return shopRequest<ProductDetailDto>(
      `/admin/shop/products/${productId}/publish`,
      {
        method: "PATCH",
        body: JSON.stringify({ isPublished }),
      }
    );
  },
  deleteProduct(productId: number) {
    return shopRequest<void>(`/admin/shop/products/${productId}`, {
      method: "DELETE",
    });
  },

  createOption(productId: number, input: AdminProductOptionInput) {
    return shopRequest<ProductOptionDto>(
      `/admin/shop/products/${productId}/options`,
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    );
  },
  deleteOption(productId: number, optionId: number) {
    return shopRequest<void>(
      `/admin/shop/products/${productId}/options/${optionId}`,
      {
        method: "DELETE",
      }
    );
  },

  createSku(productId: number, input: AdminProductSkuInput) {
    return shopRequest<ProductSkuDto>(
      `/admin/shop/products/${productId}/skus`,
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    );
  },
  updateSku(productId: number, skuId: number, input: AdminProductSkuInput) {
    return shopRequest<ProductSkuDto>(
      `/admin/shop/products/${productId}/skus/${skuId}`,
      {
        method: "PUT",
        body: JSON.stringify(input),
      }
    );
  },
  deactivateSku(productId: number, skuId: number) {
    return shopRequest<void>(
      `/admin/shop/products/${productId}/skus/${skuId}`,
      {
        method: "DELETE",
      }
    );
  },

  listOrders(
    params: {
      status?: string;
      paymentStatus?: string;
      orderCode?: string;
      page?: number;
      size?: number;
    } = {}
  ) {
    return shopRequest<PageResponse<OrderDto>>(
      `/admin/shop/orders${buildQuery(params)}`
    );
  },
  updateOrderStatus(orderId: number, input: AdminUpdateOrderStatusInput) {
    return shopRequest<OrderDto>(`/admin/shop/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  listVouchers() {
    return shopRequest<VoucherDto[]>("/admin/shop/vouchers");
  },
  createVoucher(input: AdminVoucherInput) {
    return shopRequest<VoucherDto>("/admin/shop/vouchers", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  updateVoucher(voucherId: number, input: AdminVoucherInput) {
    return shopRequest<VoucherDto>(`/admin/shop/vouchers/${voucherId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },
  toggleVoucherActive(voucherId: number, isActive: boolean) {
    return shopRequest<VoucherDto>(
      `/admin/shop/vouchers/${voucherId}/active`,
      {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      }
    );
  },

  listReviews(
    params: { isHidden?: boolean; productId?: number; page?: number; size?: number } = {}
  ) {
    return shopRequest<PageResponse<ReviewDto>>(
      `/admin/shop/reviews${buildQuery(params)}`
    );
  },
  updateReviewVisibility(reviewId: number, isHidden: boolean) {
    return shopRequest<ReviewDto>(`/admin/shop/reviews/${reviewId}/visibility`, {
      method: "PATCH",
      body: JSON.stringify({ isHidden }),
    });
  },

  getAnalyticsOverview(lowStockThreshold = 10) {
    return shopRequest<ShopAnalyticsOverviewDto>(
      `/admin/shop/analytics/overview${buildQuery({ lowStockThreshold })}`
    );
  },
};
