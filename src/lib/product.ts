import { formatCurrency } from "./format";

/** Minimal shape needed to render a product tile. */
export interface CardProduct {
  id: string;
  image?: string;
  title: string;
  price: string;
  rating?: number;
  reviewCount?: number;
}

interface ProductLike {
  productUuid: string;
  productName: string;
  avatarUrl?: string;
  minPrice?: number;
  maxPrice?: number;
  averageRating?: number;
  reviewCount?: number;
}

export function formatPriceRange(min?: number, max?: number) {
  if (min == null) return "Liên hệ";
  if (max != null && max !== min) return `${formatCurrency(min)} - ${formatCurrency(max)}`;
  return formatCurrency(min);
}

export function toCardProduct(p: ProductLike): CardProduct {
  return {
    id: String(p.productUuid),
    image: p.avatarUrl || undefined,
    title: p.productName,
    price: formatPriceRange(p.minPrice, p.maxPrice),
    rating: p.averageRating,
    reviewCount: p.reviewCount,
  };
}
