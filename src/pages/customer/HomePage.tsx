import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { PackageSearch, Star, X } from "lucide-react";
import PromotionCarousel from "../../components/PromotionCarousel";
import { FilterCards } from "../../components/FilterCards";
import ProductFeed from "../../components/ProductFeed";
import * as customerApi from "../../lib/customerApi";
import type { BrandCategory, BrandItem, CategoryItem } from "../../lib/customerApi";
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

function PillGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 text-sm font-semibold text-slate-700">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Pill({ active, label, onClick, children }: { active: boolean; label?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-xl border bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-[var(--color-primary)]/50 ${
        active ? "border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20" : "border-slate-200/80"
      }`}
    >
      {children}
    </button>
  );
}

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get("keyword") ?? "";
  const categoryUuid = searchParams.get("categoryUuid") ?? "";
  const brandUuid = searchParams.get("brandUuid") ?? "";
  const minRatingParam = searchParams.get("minRating") ?? "";
  const minRating = MIN_RATING_OPTIONS.includes(Number(minRatingParam)) ? minRatingParam : "";
  const sortParam = searchParams.get("sort") ?? "";
  // Relevance only makes sense with a keyword; it is then the default order.
  const defaultSort: SortKey = keyword ? "relevance" : "newest";
  const sort: SortKey =
    sortParam in SORT_OPTIONS && (sortParam !== "relevance" || keyword) ? (sortParam as SortKey) : defaultSort;

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [brandCategories, setBrandCategories] = useState<BrandCategory[] | null>(null);
  const [products, setProducts] = useState<CardProduct[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  const isFiltering = !!(keyword || categoryUuid || brandUuid || minRating);
  const hasMore = page < totalPages - 1;

  useEffect(() => {
    let mounted = true;
    void Promise.all([customerApi.getCategories(), customerApi.getBrands(), customerApi.getBrandCategories()]).then(([cats, brs, pairs]) => {
      if (!mounted) return;
      setCategories(cats);
      setBrands(brs);
      setBrandCategories(pairs);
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
        categoryUuid: categoryUuid || undefined,
        brandUuid: brandUuid || undefined,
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
    [keyword, categoryUuid, brandUuid, minRating, sort],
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

  const selectedCategoryName = categories.find((c) => c.categoryUuid === categoryUuid)?.categoryName;
  const selectedBrandName = brands.find((b) => b.brandUuid === brandUuid)?.brandName;
  // Each row only offers what has products with the other row's choice. The active card always stays, to be unselected.
  const sellsTogether = (brand: string, category: string) =>
    !brandCategories || brandCategories.some((p) => p.brandUuid === brand && p.categoryUuid === category);
  const visibleCategories = categories.filter(
    (c) => !brandUuid || c.categoryUuid === categoryUuid || sellsTogether(brandUuid, c.categoryUuid),
  );
  const visibleBrands = brands.filter(
    (b) => !categoryUuid || b.brandUuid === brandUuid || sellsTogether(b.brandUuid, categoryUuid),
  );
  const initialLoading = loading && products.length === 0;

  return (
    <div className="pb-8">
      {!isFiltering && <PromotionCarousel />}
      <FilterCards
        label="Danh mục"
        cards={visibleCategories.map((c) => ({ uuid: c.categoryUuid, name: c.categoryName, image: c.imageUrl }))}
        activeUuid={categoryUuid}
        onSelect={(uuid) => updateFilter("categoryUuid", uuid)}
      />
      <FilterCards
        label="Thương hiệu"
        cards={visibleBrands.map((b) => ({ uuid: b.brandUuid, name: b.brandName, image: b.brandImage }))}
        activeUuid={brandUuid}
        onSelect={(uuid) => updateFilter("brandUuid", uuid)}
      />

      <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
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
        </div>

        <div className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
          <PillGroup label="Sắp xếp">
            {(Object.keys(SORT_OPTIONS) as SortKey[])
              .filter((key) => key !== "relevance" || keyword)
              .map((key) => (
                <Pill key={key} active={sort === key} onClick={() => updateFilter("sort", key === defaultSort ? "" : key)}>
                  {SORT_OPTIONS[key].label}
                </Pill>
              ))}
          </PillGroup>
          <PillGroup label="Đánh giá">
            {MIN_RATING_OPTIONS.map((r) => {
              const active = minRating === String(r);
              return (
                <Pill key={r} active={active} label={`Từ ${r} sao trở lên`} onClick={() => updateFilter("minRating", active ? "" : String(r))}>
                  {r} <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> trở lên
                </Pill>
              );
            })}
          </PillGroup>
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
                onRemove={() => updateFilter("categoryUuid", "")}
                tone="bg-emerald-50 text-emerald-700"
              />
            )}
            {selectedBrandName && (
              <FilterChip
                label={`Thương hiệu: ${selectedBrandName}`}
                onRemove={() => updateFilter("brandUuid", "")}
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
