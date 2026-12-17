import type { CardProduct } from "../lib/product";
import ProductCard from "./ProductCard";

interface Props {
  products: CardProduct[];
  loading?: boolean;
}

function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
      <div className="aspect-square animate-pulse bg-slate-200" />
      <div className="space-y-2 p-3">
        <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
      </div>
    </div>
  );
}

export function ProductFeed({ products, loading = false }: Props) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {loading
          ? Array.from({ length: 10 }, (_, i) => <ProductCardSkeleton key={i} />)
          : products.map((p) => <ProductCard key={p.id} {...p} />)}
      </div>
    </section>
  );
}

export default ProductFeed;
