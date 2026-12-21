import { useEffect, useState } from "react";
import * as customerApi from "../lib/customerApi";
import { toCardProduct, type CardProduct } from "../lib/product";
import ProductFeed from "./ProductFeed";

/** "Sản phẩm tương tự" block, backed by Elasticsearch more_like_this. Hidden when there is nothing to show. */
export function SimilarProducts({ productUuid }: { productUuid: string }) {
  const [products, setProducts] = useState<CardProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void customerApi.getSimilarProducts(productUuid, 10).then((items) => {
      if (!active) return;
      setProducts(items.map(toCardProduct));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [productUuid]);

  if (!loading && products.length === 0) return null;

  return (
    <section aria-labelledby="similar-products-heading" className="mt-12">
      <h2 id="similar-products-heading" className="text-lg font-bold text-slate-900">
        Sản phẩm tương tự
      </h2>
      {/* ProductFeed brings its own page gutter; cancel it out inside the product page container */}
      <div className="-mx-4 sm:-mx-6">
        <ProductFeed products={products} loading={loading} />
      </div>
    </section>
  );
}

export default SimilarProducts;
