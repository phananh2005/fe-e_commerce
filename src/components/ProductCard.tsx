import { memo } from "react";
import { Link } from "react-router-dom";
import type { CardProduct } from "../lib/product";
import { ProductImage } from "./ProductImage";
import { Star } from "lucide-react";

export const ProductCard = memo(function ProductCard({ id, image, title, price, rating, reviewCount }: CardProduct) {
  return (
    <Link
      to={`/products/${id}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white transition hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 hover:shadow-lg"
    >
      <div className="aspect-square overflow-hidden bg-slate-50">
        <ProductImage
          src={image}
          alt={title}
          className="h-full w-full transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-5 text-slate-800">
          {title}
        </h3>
        <div className="mt-auto text-base font-bold text-[var(--color-primary)]">{price}</div>
        {!!reviewCount && rating != null && (
          <div className="flex items-center gap-1 text-xs text-slate-500" aria-label={`${rating.toFixed(1)} sao, ${reviewCount} đánh giá`}>
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
            <span className="font-medium text-slate-700">{rating.toFixed(1)}</span>
            <span>({reviewCount.toLocaleString("vi-VN")})</span>
          </div>
        )}
      </div>
    </Link>
  );
});

export default ProductCard;
