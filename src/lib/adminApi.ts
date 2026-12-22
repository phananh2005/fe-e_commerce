import { authRequest, requestJson as publicRequest } from "./api";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  token?: string;
  headers?: Record<string, string>;
}

export interface PageResult<T> {
  content: T[];
  page?: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

export interface DashboardOverview {
  totalUsers: number;
  totalProducts: number;
}

export interface OrderStatusStatistic {
  status: string;
  count: number;
}

export interface OrderStatistics {
  fromDate: string;
  toDate: string;
  totalOrders: number;
  paidOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  shippingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  totalRevenue: number;
  statusStatistics: OrderStatusStatistic[];
}

export interface RevenueItem {
  period: string;
  orders: number;
  paidOrders: number;
  revenue: number;
}

export interface RevenueReport {
  groupBy: string;
  fromDate: string;
  toDate: string;
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
  items: RevenueItem[];
}

export interface AdminUser {
  uuid: string;
  username: string;
  email: string | null;
  fullName: string | null;
  avatarUrl?: string | null;
  phoneNumber: string | null;
  roles: string[];
  isEnabled: boolean;
  createdAt?: string;
}

export interface StaffCustomerInfo {
  uuid: string;
  username: string;
  email: string | null;
  fullName: string | null;
  avatarUrl?: string | null;
  phoneNumber: string | null;
  address: string | null;
  roles: string[];
  isEnabled: boolean;
  createdAt?: string;
  createdBy?: string | null;
  modifiedAt?: string;
  modifiedBy?: string | null;
}

export interface AdminProduct {
  uuid: string;
  name: string;
  avatarUrl: string | null;
  status: string;
  createdAt?: string | null;
  createdBy?: string | null;
  modifiedAt?: string | null;
  modifiedBy?: string | null;
}

export interface Brand {
  brandUuid: string;
  brandName: string;
  brandDescription: string | null;
  brandImage: string | null;
  isEnabled: boolean;
  createdAt?: string;
  modifiedAt?: string;
  createdBy?: string | null;
  modifiedBy?: string | null;
}

export interface Category {
  categoryUuid: string;
  categoryName: string;
  categoryDescription: string | null;
  imageUrl: string | null;
  isEnabled: boolean;
  createdAt?: string;
  modifiedAt?: string;
  createdBy?: string | null;
  modifiedBy?: string | null;
}

export interface StaffOrderItem {
  productUuid: string;
  productName: string;
  skuCode: string;
  quantity: number;
  price: number;
  variantImageUrl: string;
}

export interface StaffOrder {
  orderUuid: string;
  userUuid: string;
  username: string;
  totalPrice: number;
  status: string;
  createdAt: string;
  modifiedAt: string;
  items: StaffOrderItem[];
}

export type ProductStatus = "ACTIVE" | "INACTIVE" | "DRAFT";
export type OrderStatus =
  | "CONFIRMED"
  | "SHIPPING"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";
export type UserStatus = "active" | "inactive";

function requestJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, token, headers } = options;
  if (token) {
    return authRequest<T>(path, token, { method, body, headers });
  }
  return publicRequest<T>(path, { method, body, headers });
}

function buildQuery(
  params: Record<
    string,
    string | number | boolean | Array<string | number> | undefined
  >,
) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") {
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => searchParams.append(key, String(item)));
      return;
    }

    searchParams.set(key, String(value));
  });

  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : "";
}

export function getDashboardOverview(token: string) {
  return requestJson<DashboardOverview>("/management/statistics/overview", {
    token,
  });
}

export function getOrderStatistics(
  token: string,
  body: { fromDate: string; toDate: string },
) {
  return requestJson<OrderStatistics>("/management/statistics/orders", {
    method: "POST",
    token,
    body,
  });
}

export function getRevenueReport(
  token: string,
  body: {
    fromDate: string;
    toDate: string;
    groupBy?: "DAY" | "MONTH" | "QUARTER" | "YEAR";
  },
) {
  return requestJson<RevenueReport>("/management/statistics/revenue", {
    method: "POST",
    token,
    body,
  });
}

export function createBrand(
  token: string,
  body: { name: string; description?: string; imageUrl?: string },
) {
  return requestJson<void>("/management/brands", {
    method: "POST",
    token,
    body,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
}

export function updateBrand(
  token: string,
  body: {
    brandUuid: string;
    name: string;
    description?: string;
    imageUrl?: string | null;
  },
) {
  return requestJson<void>("/management/brands/update", {
    method: "PATCH",
    token,
    body,
  });
}

export function updateBrandStatus(
  token: string,
  brandUuid: string,
  status: string,
) {
  return requestJson<void>(`/management/brands/${brandUuid}/${status}`, {
    method: "PATCH",
    token,
  });
}

export function createCategory(
  token: string,
  body: {
    categoryName: string;
    categoryDescription?: string;
    imageUrl?: string;
  },
) {
  return requestJson<void>("/management/categories", {
    method: "POST",
    token,
    body,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
}

export function updateCategory(
  token: string,
  body: {
    categoryUuid: string;
    categoryName?: string;
    categoryDescription?: string;
    imageUrl?: string | null;
  },
) {
  return requestJson<void>("/management/categories", {
    method: "PUT",
    token,
    body,
  });
}

export function updateCategoryStatus(
  token: string,
  categoryUuid: string,
  status: string,
) {
  return requestJson<void>(`/management/categories/${categoryUuid}/${status}`, {
    method: "PATCH",
    token,
  });
}

export function createProduct(
  token: string,
  body: {
    name?: string;
    description?: string;
    categoryUuid?: string;
    brandUuid?: string;
    productAvatarUrl?: string;
    productStatus?: "ACTIVE" | "DRAFT" | "INACTIVE";
    variants?: Array<{
      skuCode: string;
      price: number;
      stockQuantity: number;
      attributes?: Record<string, string>;
      variantAvatarUrl?: string;
      variantDetailImageUrls?: string[];
    }>;
  },
) {
  return requestJson<void>("/management/product/create", {
    method: "POST",
    token,
    body,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
}

export function updateProduct(
  token: string,
  body: {
    productUuid: string;
    name?: string;
    description?: string;
    categoryUuid?: string;
    brandUuid?: string;
    productAvatarUrl?: string | null;
    /** V1.4.3: đổi tên từ 'variants' → 'existVariants' */
    existVariants?: Array<{
      variantUuid: string;
      price: number;
      stockQuantity: number;
      status?: "ACTIVE" | "INACTIVE";
      attributes?: Record<string, string>;
      variantAvatarUrl?: string | null;
      variantDetailImageUuidsToDelete?: string[];
      /** V1.4.3: đổi tên từ 'variantImagesUrlsToAdd' → 'variantDetailImageUrlsToAdd' */
      variantDetailImageUrlsToAdd?: string[];
    }>;
    /** V1.3.9: tạo variant mới inline */
    newVariants?: Array<{
      skuCode: string;
      price: number;
      stockQuantity: number;
      status?: "ACTIVE" | "INACTIVE";
      attributes?: Record<string, string>;
      variantAvatarUrl?: string;
      /** V1.4.3: đổi tên từ 'variantImageUrls' → 'variantDetailImageUrls' */
      variantDetailImageUrls?: string[];
    }>;
  },
) {
  return requestJson<void>("/management/product/update", {
    method: "PUT",
    token,
    body,
  });
}

/** Từ GET /management/product/{id} — theo api-docs.json */
export interface ProductDetailResponseForManagement {
  uuid: string;
  name: string;
  description: string | null;
  avatarUrl: string | null;
  status: string;
  categoryUuid: string | null;
  brandUuid: string | null;
  createdBy: string | null;
  createdAt: string | null;
  modifiedBy: string | null;
  modifiedAt: string | null;
}

export function getProductDetail(token: string, productUuid: string) {
  return requestJson<ProductDetailResponseForManagement>(`/management/product/${productUuid}`, {
    token,
  });
}

export function updateProductStatus(
  token: string,
  productUuid: string,
  status: ProductStatus,
) {
  return requestJson<void>(`/management/product/${productUuid}/${status}`, {
    method: "PATCH",
    token,
  });
}

export function updateUserRole(
  token: string,
  body: { userUuid: string; roleNames: string[] },
) {
  return requestJson<void>("/management/users/update-role", {
    method: "PATCH",
    token,
    body,
  });
}

export function createUser(
  token: string,
  body: {
    username: string;
    password?: string;
    email?: string;
    fullName?: string;
    phoneNumber?: string;
    address?: string;
    roles?: string[];
  },
) {
  const { roles, ...rest } = body;
  const payload: any = {
    ...rest,
    roleNames: roles?.length ? roles : ["ROLE_CUSTOMER"],
  };
  
  if (!payload.email?.trim()) delete payload.email;
  if (!payload.address?.trim()) delete payload.address;
  if (!payload.phoneNumber?.trim()) delete payload.phoneNumber;

  return requestJson<void>("/management/users", {
    method: "POST",
    token,
    body: payload,
  });
}

export function updateUserStatus(
  token: string,
  userUuid: string,
  status: UserStatus,
) {
  return requestJson<void>(`/management/users/${userUuid}/${status}`, {
    method: "PATCH",
    token,
  });
}

export function updateOrderStatus(
  token: string,
  orderUuid: string,
  status: OrderStatus,
  cancellationReason?: string,
) {
  return requestJson<StaffOrder>(`/management/order/${orderUuid}`, {
    method: "PATCH",
    token,
    body: { status, cancellationReason },
  });
}

export function searchUsers(
  token: string,
  params: {
    userIdentifier?: string;
    userInfo?: string;
    enabled?: boolean | null;
    roleNames?: string[];
    page?: number;
    size?: number;
    sortBy?: string;
    sortType?: "asc" | "desc";
  },
) {
  return requestJson<PageResult<AdminUser>>(
    `/management/users${buildQuery({
      userIdentifier: params.userIdentifier,
      userInfo: params.userInfo,
      enabled: params.enabled ?? undefined,
      roleNames: params.roleNames,
      page: params.page,
      size: params.size,
      sortBy: params.sortBy,
      sortType: params.sortType,
    })}`,
    { token },
  );
}

export function getStaffCustomerInfo(token: string, userUuid: string) {
  return requestJson<StaffCustomerInfo>(`/management/users/info/${userUuid}`, {
    token,
  });
}

export function searchProducts(
  token: string,
  params: {
    productSearch?: string;
    categoryUuids?: string[];
    brandUuids?: string[];
    status?: string | null;
    page?: number;
    size?: number;
    sortBy?: string;
    sortType?: "asc" | "desc";
  },
) {
  return requestJson<PageResult<AdminProduct>>(
    `/management/product/search${buildQuery({
      productSearch: params.productSearch,
      categoryUuids: params.categoryUuids,
      brandUuids: params.brandUuids,
      status: params.status ?? undefined,
      page: params.page,
      size: params.size,
      sortBy: params.sortBy,
      sortType: params.sortType,
    })}`,
    { token },
  );
}

export function searchBrands(
  token: string,
  params: {
    name?: string;
    enabled?: boolean | null;
    page?: number;
    size?: number;
    sortBy?: string;
    sortType?: "asc" | "desc";
  },
) {
  return requestJson<PageResult<Brand>>(
    `/management/brands/search${buildQuery({
      name: params.name,
      enabled: params.enabled ?? undefined,
      page: params.page,
      size: params.size,
      sortBy: params.sortBy,
      sortType: params.sortType,
    })}`,
    { token },
  );
}

export function searchCategories(
  token: string,
  params: {
    name?: string;
    enabled?: boolean | null;
    page?: number;
    size?: number;
    sortBy?: string;
    sortType?: "asc" | "desc";
  },
) {
  return requestJson<PageResult<Category>>(
    `/management/categories/search${buildQuery({
      name: params.name,
      enabled: params.enabled ?? undefined,
      page: params.page,
      size: params.size,
      sortBy: params.sortBy,
      sortType: params.sortType,
    })}`,
    { token },
  );
}

export function searchOrders(
  token: string,
  params: {
    orderUuid?: string;
    status?: string;
    createdFromDate?: string;
    createdToDate?: string;
    userUuid?: string;
    page?: number;
    size?: number;
    sortBy?: string;
    sortType?: "asc" | "desc";
  },
) {
  return requestJson<PageResult<StaffOrder>>(
    `/management/order/search${buildQuery({
      orderUuid: params.orderUuid,
      status: params.status,
      createdFromDate: params.createdFromDate,
      createdToDate: params.createdToDate,
      userUuid: params.userUuid,
      page: params.page,
      size: params.size,
      sortBy: params.sortBy,
      sortType: params.sortType,
    })}`,
    { token },
  );
}
export interface AdminOrderDetailResponse {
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
  items: StaffOrderItem[];
}

export function getOrderDetail(token: string, orderUuid: string) {
  return requestJson<AdminOrderDetailResponse>(`/management/order/${orderUuid}`, { token });
}

/** Từ GET /management/product/{productId}/variants
 *  Schema: ProductVariantResponseForManagement (api-docs.json) */
export interface AdminVariant {
  /** API trả về 'uuid' */
  uuid: string;
  skuCode: string;
  price: number;
  stockQuantity: number;
  status?: string;
  createdAt?: string;
  modifiedAt?: string;
  createdBy?: string;
  modifiedBy?: string;
  attributes?: Array<{
    attributeId?: number;
    attributeName: string;
    attributeValue: string;
  }>;
  variantImageUrl?: Array<{
    imageUuid: string;
    imageUrl: string;
    /** API trả về 'avatar' (không phải 'isAvatar') — schema: Image */
    avatar: boolean;
  }>;
}

export function getProductVariants(token: string, productUuid: string) {
  return requestJson<AdminVariant[]>(
    `/management/product/${productUuid}/variants`,
    { token },
  );
}

/** @deprecated V1.3.9: endpoint đã bị xóa. Dùng updateProduct({ newVariants: [...] }) thay thế. */
export function addProductVariant(): Promise<void> {
  return Promise.reject(new Error("addProductVariant đã bị xóa (V1.3.9). Dùng updateProduct.newVariants"));
}

export function updateVariantStockAndPrice(
  token: string,
  variantUuid: string,
  data: { stockQuantity?: number; price?: number; status?: "ACTIVE" | "INACTIVE" },
) {
  return requestJson<void>(
    `/management/product/variant/${variantUuid}`,
    { method: "PATCH", token, body: data },
  );
}

export function getProductVariantsSummary(token: string, productUuid: string) {
  return requestJson<{
    productUuid: string;
    variants: Array<{
      variantUuid: string;
      skuCode: string;
      stockQuantity: number;
      price: number;
      status?: string;
      avatarImageUrl: string | null;
    }>;
  }>(`/management/product/${productUuid}/variants/summary`, { token });
}

export interface RoleOption {
  id: number;
  roleName: string;
}

export function getRoleOptions(token: string) {
  return requestJson<RoleOption[]>("/management/users/roles", { token });
}

export type VoucherType = "PERCENT" | "FIXED";

export interface VoucherBody {
  description?: string;
  type: VoucherType;
  value: number;
  maxDiscount: number | null;
  minOrderValue: number;
  usageLimit: number;
  perUserLimit: number;
  startAt: string;
  endAt: string;
}

export interface Voucher extends Omit<VoucherBody, "description"> {
  uuid: string;
  code: string;
  description: string | null;
  usedCount: number;
  isEnabled: boolean;
  createdAt?: string;
  createdBy?: string | null;
}

export function searchVouchers(
  token: string,
  params: {
    code?: string;
    enabled?: boolean | null;
    page?: number;
    size?: number;
    sortBy?: string;
    sortType?: "asc" | "desc";
  },
) {
  return requestJson<PageResult<Voucher>>(
    `/management/vouchers/search${buildQuery({ ...params, enabled: params.enabled ?? undefined })}`,
    { token },
  );
}

export function createVoucher(token: string, body: VoucherBody & { code: string }) {
  return requestJson<void>("/management/vouchers", {
    method: "POST",
    token,
    body,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
}

export function updateVoucher(token: string, uuid: string, body: VoucherBody) {
  return requestJson<void>(`/management/vouchers/${uuid}`, { method: "PUT", token, body });
}

export function updateVoucherStatus(token: string, uuid: string, status: "ACTIVE" | "INACTIVE") {
  return requestJson<void>(`/management/vouchers/${uuid}/${status}`, { method: "PATCH", token });
}

export interface BannerBody {
  title: string;
  imageUrl: string;
  linkUrl: string | null;
  displayOrder: number;
  startAt: string;
  /** null = never ends */
  endAt: string | null;
}

export interface Banner extends BannerBody {
  uuid: string;
  isEnabled: boolean;
}

export function searchBanners(
  token: string,
  params: { title?: string; enabled?: boolean | null; page?: number; size?: number },
) {
  return requestJson<PageResult<Banner>>(
    `/management/banners/search${buildQuery({ ...params, enabled: params.enabled ?? undefined })}`,
    { token },
  );
}

export function createBanner(token: string, body: BannerBody) {
  return requestJson<void>("/management/banners", {
    method: "POST",
    token,
    body,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
}

export function updateBanner(token: string, uuid: string, body: BannerBody) {
  return requestJson<void>(`/management/banners/${uuid}`, { method: "PUT", token, body });
}

export function updateBannerStatus(token: string, uuid: string, status: "ACTIVE" | "INACTIVE") {
  return requestJson<void>(`/management/banners/${uuid}/${status}`, { method: "PATCH", token });
}

export function deleteBanner(token: string, uuid: string) {
  return requestJson<void>(`/management/banners/${uuid}`, { method: "DELETE", token });
}
