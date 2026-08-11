export interface CartItem {
  cartItemUuid: string;
  productUuid: string;
  productName: string;
  productStatus?: string;
  currentVariantUuid?: string;
  variantSkuCode?: string;
  variantImageUrl?: string;
  variantPrice: number;
  stockQuantity: number;
  cartItemQuantity: number;
  // --- Frontend-only UI fields ---
  // These fields are not returned by the API but are used by the UI for rendering
  shopId?: number; 
  shopName?: string; 
  color?: string;
  storage?: string;
}

export interface ShopGroup {
  shopId?: number;
  shopName: string;
  items: CartItem[];
}

export interface OrderSummary {
  itemsTotal: number;
  shippingFee: number;
  discount: number;
  grandTotal: number;
  totalQuantity: number;
}
