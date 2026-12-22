import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { ProductImage } from "./ProductImage";
import { useDebounce } from "../hooks/useDebounce";
import { getProduct, searchProducts, type BrandItem, type CategoryItem } from "../lib/customerApi";

export type BannerLinkType = "none" | "product" | "brand" | "category" | "other";

/** `url` is empty until something is chosen. */
export interface BannerLink {
  type: BannerLinkType;
  url: string;
}

export interface BannerCatalog {
  brands: BrandItem[];
  categories: CategoryItem[];
}

interface Target {
  url: string;
  name: string;
  image?: string | null;
}

const TYPE_LABELS: Record<BannerLinkType, string> = {
  none: "Không liên kết",
  product: "Sản phẩm",
  brand: "Thương hiệu",
  category: "Danh mục",
  other: "Liên kết khác",
};

const FIELD =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary)]/10";

const PRODUCT_URL = /^\/products\/([^/?#]+)$/;

export function parseBannerLink(url: string | null): BannerLink {
  if (!url) return { type: "none", url: "" };
  if (PRODUCT_URL.test(url)) return { type: "product", url };
  if (/^\/\?brandUuid=[\w-]+$/.test(url)) return { type: "brand", url };
  if (/^\/\?categoryUuid=[\w-]+$/.test(url)) return { type: "category", url };
  return { type: "other", url };
}

function catalogTargets(type: BannerLinkType, { brands, categories }: BannerCatalog): Target[] {
  if (type === "brand") return brands.map((b) => ({ url: `/?brandUuid=${b.brandUuid}`, name: b.brandName, image: b.brandImage }));
  if (type === "category") return categories.map((c) => ({ url: `/?categoryUuid=${c.categoryUuid}`, name: c.categoryName, image: c.imageUrl }));
  return [];
}

/** What a saved link points to. undefined = loading, null = no longer in the shop. */
function useTarget({ type, url }: BannerLink, catalog: BannerCatalog | null): Target | null | undefined {
  const productUuid = type === "product" ? PRODUCT_URL.exec(url)?.[1] : undefined;
  const [product, setProduct] = useState<Target | null>();

  useEffect(() => {
    if (!productUuid) return;
    let active = true;
    setProduct(undefined);
    void getProduct(productUuid).then((p) => {
      if (active) setProduct(p && { url: `/products/${productUuid}`, name: p.productName, image: p.avatarUrl });
    });
    return () => { active = false; };
  }, [productUuid]);

  if (type === "product") return product;
  if (!catalog) return undefined;
  return catalogTargets(type, catalog).find((t) => t.url === url) ?? null;
}

/** One line for the banner list, e.g. "Thương hiệu: Apple". */
export function BannerLinkLabel({ url, catalog }: { url: string | null; catalog: BannerCatalog | null }) {
  const link = parseBannerLink(url);
  const target = useTarget(link, catalog);
  if (link.type === "none") return <>Không liên kết</>;
  if (link.type === "other") return <>{link.url}</>;
  return <>{TYPE_LABELS[link.type]}: {target === undefined ? "…" : target?.name ?? "không còn hiển thị"}</>;
}

/** Accent-insensitive, so "dien thoai" finds "Điện thoại". */
function fold(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
}

function TargetInfo({ target }: { target: Target }) {
  return (
    <>
      <ProductImage key={target.image} src={target.image} alt="" className="h-10 w-10 shrink-0 rounded-lg" />
      <span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium text-slate-900">{target.name}</span>
    </>
  );
}

function TargetSearch({ type, catalog, onSelect }: { type: "product" | "brand" | "category"; catalog: BannerCatalog | null; onSelect: (url: string) => void }) {
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebounce(keyword.trim(), 300);
  const [products, setProducts] = useState<Target[] | null>(null);
  const label = TYPE_LABELS[type].toLowerCase();

  useEffect(() => {
    if (type !== "product") return;
    let active = true;
    void searchProducts({ keyword: debouncedKeyword || undefined, size: 20 }).then((found) => {
      if (active) setProducts(found.map((p) => ({ url: `/products/${p.productUuid}`, name: p.productName, image: p.avatarUrl })));
    });
    return () => { active = false; };
  }, [type, debouncedKeyword]);

  const targets = type === "product"
    ? products
    : catalog && catalogTargets(type, catalog).filter((t) => fold(t.name).includes(fold(keyword.trim())));

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200">
      <div className="relative border-b border-slate-200">
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          autoFocus
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          // Enter would submit the banner form.
          onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
          placeholder={`Tìm ${label}...`}
          aria-label={`Tìm ${label}`}
          className="w-full py-3 pl-11 pr-4 text-sm outline-none"
        />
      </div>
      <ul aria-label={`Chọn ${label}`} className="h-56 overflow-y-auto p-1">
        {targets?.map((t) => (
          <li key={t.url}>
            <button type="button" onClick={() => onSelect(t.url)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-slate-100">
              <TargetInfo target={t} />
            </button>
          </li>
        ))}
        {!targets && <li className="py-6 text-center text-sm text-slate-500">Đang tải…</li>}
        {targets?.length === 0 && <li className="py-6 text-center text-sm text-slate-500">Không tìm thấy {label} nào.</li>}
      </ul>
    </div>
  );
}

interface Props {
  value: BannerLink;
  onChange: (value: BannerLink) => void;
  /** null while loading */
  catalog: BannerCatalog | null;
}

/** Chooses what opens when a banner is clicked, without having to know any URL. */
export function BannerLinkPicker({ value, onChange, catalog }: Props) {
  const target = useTarget(value, catalog);
  const { type, url } = value;

  return (
    <div className="space-y-3">
      <select
        id="banner-link-type"
        value={type}
        onChange={(e) => onChange({ type: e.target.value as BannerLinkType, url: "" })}
        className={FIELD}
      >
        {Object.entries(TYPE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>

      {type === "other" && (
        <input
          required
          maxLength={500}
          value={url}
          onChange={(e) => onChange({ type, url: e.target.value })}
          placeholder="/orders hoặc https://..."
          aria-label="Địa chỉ liên kết"
          className={FIELD}
        />
      )}

      {(type === "product" || type === "brand" || type === "category") && (url ? (
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/5 px-3 py-2">
          {target ? <TargetInfo target={target} /> : (
            <span className="flex-1 py-2 text-sm text-slate-600">
              {target === undefined ? "Đang tải…" : `${TYPE_LABELS[type]} này không còn hiển thị.`}
            </span>
          )}
          <button type="button" onClick={() => onChange({ type, url: "" })} className="shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-[var(--color-primary)] hover:bg-white">
            Chọn lại
          </button>
        </div>
      ) : (
        <TargetSearch key={type} type={type} catalog={catalog} onSelect={(selected) => onChange({ type, url: selected })} />
      ))}
    </div>
  );
}
