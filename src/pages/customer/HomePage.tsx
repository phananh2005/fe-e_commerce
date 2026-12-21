import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, PackageSearch, SlidersHorizontal, X } from "lucide-react";
import PromotionCarousel from "../../components/PromotionCarousel";
import QuickCategories from "../../components/QuickCategories";
import ProductFeed from "../../components/ProductFeed";
import * as customerApi from "../../lib/customerApi";
import type { BrandItem, CategoryItem } from "../../lib/customerApi";
import { toCardProduct, type CardProduct } from "../../lib/product";

const PAGE_SIZE = 20;

// "relevance" sends no sortBy: with a keyword the backend ranks by relevance (_score).
const SORT_OPTIONS = {
  relevance: { label: "Phù hợp nhất", sortBy: undefined, sortType: undefined },
  newest: { label: "Mới nhất", sortBy: "createdAt", sortType: "desc" },
  priceAsc: { label: "Giá thấp → cao", sortBy: "minPrice", sortType: "asc" },
  priceDesc: { label: "Giá cao → thấp", sortBy: "minPrice", sortType: "desc" },
  ratingDesc: { label: "Đánh giá cao nhất", sortBy: "averageRating", sortType: "desc" },
} as const;
type SortKey = keyof typeof SORT_OPTIONS;

const MIN_RATING_OPTIONS = [4, 3, 2, 1];

const selectClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary)]/10";

function FilterChip({ label, onRemove, tone }: { label: string; onRemove: () => void; tone: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${tone}`}>
      {label}
      <button type="button" onClick={onRemove} aria-label={`Bỏ lọc ${label}`} className="rounded-full p-0.5 hover:bg-black/5">
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get("keyword") ?? "";
  const categoryId = searchParams.get("categoryId") ?? "";
  const brandId = searchParams.get("brandId") ?? "";
  const minRatingParam = searchParams.get("minRating") ?? "";
  const minRating = MIN_RATING_OPTIONS.includes(Number(minRatingParam)) ? minRatingParam : "";
  const sortParam = searchParams.get("sort") ?? "";
  // Relevance only makes sense with a keyword; it is then the default order.
  const defaultSort: SortKey = keyword ? "relevance" : "newest";
  const sort: SortKey =
    sortParam in SORT_OPTIONS && (sortParam !== "relevance" || keyword) ? (sortParam as SortKey) : defaultSort;

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [products, setProducts] = useState<CardProduct[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const isFiltering = !!(keyword || categoryId || brandId || minRating);
  const hasMore = page < totalPages - 1;

  useEffect(() => {
    let mounted = true;
    void Promise.all([customerApi.getCategories(), customerApi.getBrands()]).then(([cats, brs]) => {
      if (!mounted) return;
      setCategories(cats);
      setBrands(brs);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Ignore responses from superseded queries (fast filter changes / scrolling).
  const requestId = useRef(0);

  const loadProducts = useCallback(
    async (pageNumber: number) => {
      const id = ++requestId.current;
      setLoading(true);
      const { sortBy, sortType } = SORT_OPTIONS[sort];
      const result = await customerApi.searchProductsPage({
        keyword: keyword || undefined,
        categoryId: categoryId || undefined,
        brandId: brandId || undefined,
        minRating: minRating || undefined,
        page: pageNumber,
        size: PAGE_SIZE,
        sortBy,
        sortType,
      });
      if (id !== requestId.current) return;

      const mapped = result.content.map(toCardProduct);
      setProducts((prev) => (pageNumber === 0 ? mapped : [...prev, ...mapped]));
      setTotalPages(result.totalPages);
      setTotalElements(result.totalElements);
      setPage(pageNumber);
      setLoading(false);
    },
    [keyword, categoryId, brandId, minRating, sort],
  );

  useEffect(() => {
    setProducts([]);
    void loadProducts(0);
  }, [loadProducts]);

  // Infinite scroll: one observer on a sentinel below the grid.
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || loading || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) void loadProducts(page + 1);
      },
      { rootMargin: "400px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loading, hasMore, page, loadProducts]);

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    setSearchParams(params, { replace: true });
  };

  const clearAllFilters = () => {
    const params = new URLSearchParams();
    if (sort !== "newest" && sort !== "relevance") params.set("sort", sort);
    setSearchParams(params, { replace: true });
  };

  const selectedCategoryName = categories.find((c) => String(c.categoryId) === categoryId)?.categoryName;
  const selectedBrandName = brands.find((b) => String(b.brandId) === brandId)?.brandName;
  const initialLoading = loading && products.length === 0;

  return (
    <div className="pb-8">
      {!isFiltering && <PromotionCarousel />}
      <QuickCategories
        categories={categories}
        activeId={categoryId}
        onSelect={(id) => updateFilter("categoryId", id)}
      />

      <section className="mx-auto max-w-6xl px-4 pt-2 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              {isFiltering ? "Kết quả tìm kiếm" : "Gợi ý hôm nay"}
            </h2>
            {totalElements > 0 && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                {totalElements.toLocaleString("vi-VN")} sản phẩm
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="sort-select">Sắp xếp</label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => updateFilter("sort", e.target.value === defaultSort ? "" : e.target.value)}
              className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-[var(--color-primary)]"
            >
              {Object.entries(SORT_OPTIONS)
                .filter(([key]) => key !== "relevance" || keyword)
                .map(([key, o]) => (
                  <option key={key} value={key}>{o.label}</option>
                ))}
            </select>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-controls="filter-panel"
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-medium transition ${
                showFilters
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                  : "border-slate-200 bg-white text-slate-700 hover:border-[var(--color-primary)]/50"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Bộ lọc
              <ChevronDown className={`h-3.5 w-3.5 transition ${showFilters ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>

        {isFiltering && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {keyword && (
              <FilterChip
                label={`Từ khóa: "${keyword}"`}
                onRemove={() => updateFilter("keyword", "")}
                tone="bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
              />
            )}
            {selectedCategoryName && (
              <FilterChip
                label={`Danh mục: ${selectedCategoryName}`}
                onRemove={() => updateFilter("categoryId", "")}
                tone="bg-emerald-50 text-emerald-700"
              />
            )}
            {selectedBrandName && (
              <FilterChip
                label={`Thương hiệu: ${selectedBrandName}`}
                onRemove={() => updateFilter("brandId", "")}
                tone="bg-amber-50 text-amber-700"
              />
            )}
            {minRating && (
              <FilterChip
                label={`Từ ${minRating} sao trở lên`}
                onRemove={() => updateFilter("minRating", "")}
                tone="bg-yellow-50 text-yellow-800"
              />
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
            >
              Xóa tất cả
            </button>
          </div>
        )}

        {showFilters && (
          <div id="filter-panel" className="mt-4 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Danh mục</span>
              <select value={categoryId} onChange={(e) => updateFilter("categoryId", e.target.value)} className={selectClass}>
                <option value="">Tất cả danh mục</option>
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Thương hiệu</span>
              <select value={brandId} onChange={(e) => updateFilter("brandId", e.target.value)} className={selectClass}>
                <option value="">Tất cả thương hiệu</option>
                {brands.map((b) => (
                  <option key={b.brandId} value={b.brandId}>{b.brandName}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Đánh giá</span>
              <select value={minRating} onChange={(e) => updateFilter("minRating", e.target.value)} className={selectClass}>
                <option value="">Tất cả đánh giá</option>
                {MIN_RATING_OPTIONS.map((r) => (
                  <option key={r} value={r}>Từ {r} sao trở lên</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </section>

      {!loading && products.length === 0 ? (
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <PackageSearch className="mx-auto mb-6 h-20 w-20 text-slate-300" strokeWidth={1.25} />
          <h3 className="mb-2 text-lg font-semibold text-slate-900">Không tìm thấy sản phẩm</h3>
          <p className="mb-6 text-slate-500">
            Rất tiếc, chúng tôi không tìm thấy sản phẩm nào
            {keyword ? ` phù hợp với "${keyword}"` : " trong mục này"}.
          </p>
          {isFiltering && (
            <button type="button" onClick={clearAllFilters} className="btn-primary">
              Xóa bộ lọc
            </button>
          )}
        </div>
      ) : (
        <>
          <ProductFeed products={products} loading={initialLoading} />
          {hasMore && (
            <div ref={sentinelRef} className="flex h-16 items-center justify-center">
              {loading && (
                <span
                  role="status"
                  aria-label="Đang tải thêm"
                  className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent"
                />
              )}
            </div>
          )}
          {!hasMore && products.length > 0 && (
            <p className="py-6 text-center text-sm text-slate-500">Bạn đã xem hết sản phẩm</p>
          )}
        </>
      )}
    </div>
  );
}

export default HomePage;
