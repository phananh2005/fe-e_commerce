import { authRequest, requestJson } from "./api";

/** Public GET that resolves to null instead of throwing (catalog/browse data). */
async function safeJson<T>(path: string): Promise<T | null> {
  try {
    return (await requestJson<T>(path)) ?? null;
  } catch {
    return null;
  }
}

export interface CategoryItem {
  categoryUuid: string;
  categoryName: string;
  imageUrl?: string;
}

export interface BrandItem {
  brandUuid: string;
  brandName: string;
  brandImage?: string;
}

export interface ProductShort {
  productUuid: string;
  productName: string;
  minPrice?: number;
  maxPrice?: number;
  avatarUrl?: string;
  averageRating?: number;
  reviewCount?: number;
}

export async function getCategories(): Promise<CategoryItem[]> {
  const r = await safeJson<CategoryItem[]>("/categories");
  return r ?? [];
}

export async function getBrands(): Promise<BrandItem[]> {
  const r = await safeJson<BrandItem[]>("/brands");
  return r ?? [];
}

export interface HomeBanner {
  uuid: string;
  title: string;
  imageUrl: string;
  linkUrl: string | null;
}

/** Banners to show now, in display order. */
export async function getBanners(): Promise<HomeBanner[]> {
  return (await safeJson<HomeBanner[]>("/banners")) ?? [];
}

export interface BrandCategory {
  brandUuid: string;
  categoryUuid: string;
}

/** Which brands sell in which categories; null when unknown. */
export function getBrandCategories(): Promise<BrandCategory[] | null> {
  return safeJson<BrandCategory[]>("/search/brand-categories");
}

export interface SearchProductsParams {
  keyword?: string;
  categoryUuid?: string;
  brandUuid?: string;
  minRating?: number | string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortType?: "asc" | "desc";
}

export async function searchProducts(
  params: SearchProductsParams = {},
): Promise<ProductShort[]> {
  const { content } = await searchProductsPage(params);
  return content;
}

export async function searchProductsPage(
  params: SearchProductsParams = {},
): Promise<{ content: ProductShort[]; totalElements: number; totalPages: number }> {
  const search = new URLSearchParams();
  if (params.keyword) search.set("keyword", params.keyword);
  if (params.categoryUuid) search.set("categoryUuid", params.categoryUuid);
  if (params.brandUuid) search.set("brandUuid", params.brandUuid);
  if (params.minRating) search.set("minRating", String(params.minRating));
  search.set("page", String(params.page ?? 0));
  search.set("size", String(params.size ?? 20));
  if (params.sortBy) search.set("sortBy", params.sortBy);
  if (params.sortType) search.set("sortType", params.sortType);

  const r = await safeJson<{
    content: ProductShort[];
    page?: {
      totalElements: number;
      totalPages: number;
    };
  }>(`/search?${search.toString()}`);

  return {
    content: r?.content ?? [],
    totalElements: r?.page?.totalElements ?? 0,
    totalPages: r?.page?.totalPages ?? 0,
  };
}

export interface VariantAttribute {
  attributeId?: number;
  attributeName: string;
  attributeValue: string;
}

export interface VariantImage {
  imageUuid: string;
  imageUrl: string;
  isAvatar: boolean;
}

export interface ProductVariant {
  variantUuid: string;
  variantSkuCode: string;
  variantPrice: number;
  stockQuantity: number;
  attributes?: VariantAttribute[];
  variantImageUrl?: VariantImage[];
}

export interface ProductDetail {
  productUuid: string;
  productName: string;
  productDescription?: string;
  avatarUrl?: string;
  brandUuid?: string;
  brandName?: string;
  categoryUuid?: string;
  categoryName?: string;
  minPrice?: number;
  maxPrice?: number;
  averageRating?: number;
  reviewCount?: number;
  status?: string;
  variants?: ProductVariant[];
  createdAt?: string;
  modifiedAt?: string;
  createdBy?: string;
  modifiedBy?: string;
}

export async function getProduct(uuid: string): Promise<ProductDetail | null> {
  return await safeJson<ProductDetail>(`/product/${uuid}`);
}

/** Similar products (Elasticsearch more_like_this). Empty list on failure. */
export async function getSimilarProducts(uuid: string, size = 10): Promise<ProductShort[]> {
  const r = await safeJson<ProductShort[]>(`/product/${uuid}/similar?size=${size}`);
  return r ?? [];
}

// Product reviews
export interface ProductReview {
  reviewUuid: string;
  rating: number;
  comment?: string | null;
  reviewerName: string;
  reviewerAvatarUrl?: string | null;
  createdAt: string;
  modifiedAt?: string;
}

export interface MyProductReview {
  hasDeliveredOrder: boolean;
  canReview: boolean;
  review: ProductReview | null;
}

export interface ReviewPage {
  content: ProductReview[];
  totalElements: number;
  totalPages: number;
}

export async function getProductReviews(
  uuid: string,
  params: { rating?: number; page?: number; size?: number; sortBy?: "createdAt" | "rating"; sortType?: "asc" | "desc" } = {},
): Promise<ReviewPage> {
  const search = new URLSearchParams();
  if (params.rating) search.set("rating", String(params.rating));
  search.set("page", String(params.page ?? 0));
  search.set("size", String(params.size ?? 10));
  if (params.sortBy) search.set("sortBy", params.sortBy);
  if (params.sortType) search.set("sortType", params.sortType);

  const r = await requestJson<{
    content: ProductReview[];
    page?: { totalElements: number; totalPages: number };
  }>(`/product/${uuid}/reviews?${search.toString()}`);

  return {
    content: r?.content ?? [],
    totalElements: r?.page?.totalElements ?? 0,
    totalPages: r?.page?.totalPages ?? 0,
  };
}

export function getMyReview(token: string, productUuid: string) {
  return authRequest<MyProductReview>(`/reviews/product/${productUuid}/me`, token);
}

export interface ReviewPayload {
  rating: number;
  comment?: string;
}

/** Backend returns 204 No Content on success. */
export async function createReview(token: string, productUuid: string, payload: ReviewPayload) {
  await authRequest<void>(`/reviews/product/${productUuid}`, token, {
    method: "POST",
    body: payload,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
}

export interface MyReviewItem {
  reviewUuid: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
  modifiedAt?: string;
  productUuid: string;
  productName: string;
  avatarUrl?: string | null;
}

export interface PendingReviewItem {
  productUuid: string;
  productName: string;
  avatarUrl?: string | null;
  orderUuid: string;
  deliveredAt: string;
}

export interface PageResult<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
}

async function getReviewPage<T>(path: string, token: string, page: number, size: number): Promise<PageResult<T>> {
  const r = await authRequest<{ content: T[]; page?: { totalElements: number; totalPages: number } }>(
    `${path}?page=${page}&size=${size}`,
    token,
  );
  return {
    content: r?.content ?? [],
    totalElements: r?.page?.totalElements ?? 0,
    totalPages: r?.page?.totalPages ?? 0,
  };
}

/** Reviews written by the current customer, most recently edited first. */
export function getMyReviews(token: string, page = 0, size = 10) {
  return getReviewPage<MyReviewItem>("/reviews/me", token, page, size);
}

/** Products the current customer received but has not reviewed yet, latest delivery first. */
export function getPendingReviews(token: string, page = 0, size = 10) {
  return getReviewPage<PendingReviewItem>("/reviews/pending", token, page, size);
}

export function updateReview(token: string, productUuid: string, payload: ReviewPayload) {
  return authRequest<ProductReview>(`/reviews/product/${productUuid}`, token, {
    method: "PUT",
    body: payload,
  });
}

export interface CartApiItem {
  cartItemUuid?: string;
  productUuid?: string;
  productName?: string;
  productStatus?: string;
  currentVariantUuid?: string;
  variantSkuCode?: string;
  variantImageUrl?: string;
  variantPrice?: number;
  stockQuantity?: number;
  cartItemQuantity?: number;
}

export async function getCartItems(
  token?: string,
): Promise<CartApiItem[] | null> {
  if (!token) return null;
  try {
    return (await authRequest<CartApiItem[] | null>("/cart-item/my-cart", token)) ?? null;
  } catch {
    return null;
  }
}

export async function getSearchSuggestions(keyword: string): Promise<string[]> {
  if (!keyword) return [];
  const results = await searchProducts({ keyword, page: 0, size: 6 });
  return results.map((p) => p.productName ?? "").filter(Boolean);
}

// Cart mutations
export async function addToCart(
  token: string,
  variantUuid: string,
  quantity: number,
) {
  try {
    await authRequest("/cart-item/add", token, {
      method: "POST",
      body: { variantUuid, quantity },
      headers: { "Idempotency-Key": crypto.randomUUID() },
    });
    return true;
  } catch {
    return false;
  }
}

export async function updateCartItem(
  token: string,
  cartItemUuid: string,
  variantUuid: string,
  quantity: number,
) {
  try {
    await authRequest("/cart-item/update", token, {
      method: "PATCH",
      body: { cartItemUuid, variantUuid, quantity },
    });
    return true;
  } catch {
    return false;
  }
}

export async function removeCartItems(token: string, uuids: string[]) {
  try {
    const idStr = uuids.join(",");
    await authRequest(`/cart-item/remove/${idStr}`, token, {
      method: "DELETE",
    });
    return true;
  } catch {
    return false;
  }
}

// Order preview and checkout
export async function previewOrder(
  token: string,
  items: Array<{ variantUuid: string; quantity: number }>,
  voucherCode?: string,
) {
  const query = voucherCode ? `?voucherCode=${encodeURIComponent(voucherCode)}` : "";
  // Docs mention GET with a body; POST is used because browsers drop GET bodies.
  return authRequest<any>(`/orders/preview${query}`, token, {
    method: "POST",
    body: items,
  });
}

export interface CustomerVoucher {
  code: string;
  description: string | null;
  type: "PERCENT" | "FIXED";
  value: number;
  maxDiscount: number | null;
  minOrderValue: number;
  endAt: string;
  eligible: boolean;
  discountAmount: number;
}

/** Vouchers the customer can still use; orderAmount is the items total. */
export async function getAvailableVouchers(token: string, orderAmount: number) {
  return (await authRequest<CustomerVoucher[] | null>(`/vouchers?orderAmount=${orderAmount}`, token)) ?? [];
}

export interface CheckoutPayload {
  fullName: string;
  phoneNumber: string;
  paymentMethod: string;
  shippingAddress: string;
  shippingFee: number;
  voucherCode?: string;
  items: Array<{ variantUuid: string; quantity: number }>;
}

/** Place an order. Backend returns 204 No Content on success. */
export async function checkout(token: string, payload: CheckoutPayload) {
  await authRequest<void>("/orders/checkout", token, {
    method: "POST",
    body: payload,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
  return true;
}

export interface OrderItem {
  productUuid: string;
  productName: string;
  skuCode: string;
  quantity: number;
  price: number;
  variantImageUrl: string;
}

export interface OrderSummaryResponse {
  orderUuid: string;
  status: string;
  totalPrice: number;
  /** Items + shipping - discount; totalPrice is the items only. */
  payableAmount: number;
  discountAmount: number;
  voucherCode: string | null;
  items: OrderItem[];
}

export interface OrderDetailResponse {
  orderUuid: string;
  userUuid: string;
  username: string;
  createdAt: string;
  modifiedAt: string;
  createdBy: string;
  modifiedBy: string;
  addressInfo: { fullName: string; phoneNumber: string; shippingAddress: string };
  isPaid: boolean;
  paymentDate: string | null;
  paymentMethod: string;
  shippingFee: number;
  status: string;
  totalPrice: number;
  /** Items + shipping - discount; totalPrice is the items only. */
  payableAmount: number;
  discountAmount: number;
  voucherCode: string | null;
  cancellationReason: string;
  items: OrderItem[];
}

export async function getMyOrders(
  token: string,
): Promise<OrderSummaryResponse[]> {
  const result = await authRequest<OrderSummaryResponse[] | null>(
    "/orders/my-orders",
    token,
  );
  return result ?? [];
}

export function getOrderDetail(token: string, orderUuid: string) {
  return authRequest<OrderDetailResponse>(`/orders/my-orders/${orderUuid}`, token);
}

export interface UserProfile {
  uuid: string;
  username: string;
  email: string | null;
  fullName: string | null;
  avatarUrl?: string | null;
  phoneNumber: string | null;
  address: string | null;
  roles: string[];
  isEnabled: boolean;
}

export async function getMyInfo(token: string): Promise<UserProfile> {
  return authRequest<UserProfile>("/users/my-info", token);
}

export async function updateMyInfo(
  token: string,
  body: {
    fullName: string;
    phoneNumber: string;
    address?: string;
    email?: string;
  },
) {
  await authRequest<void>("/users/update-info", token, {
    method: "PATCH",
    body,
  });
  return true;
}

export async function changePassword(
  token: string,
  body: { oldPassword: string; newPassword: string },
) {
  await authRequest<void>("/users/change-password", token, {
    method: "PATCH",
    body,
  });
  return true;
}
