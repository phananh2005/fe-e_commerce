import { Boxes } from "lucide-react";
import type { CategoryItem } from "../lib/customerApi";

interface Props {
  categories: CategoryItem[];
  activeId?: string;
  onSelect: (categoryId: string) => void;
}

/** Category shortcuts; hidden until real categories are loaded. */
export function QuickCategories({ categories, activeId, onSelect }: Props) {
  if (categories.length === 0) return null;

  return (
    <section aria-label="Danh mục" className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
      <div className="touch-scroll -mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
        <div className="flex gap-3">
          {categories.map((c) => {
            const active = String(c.categoryId) === activeId;
            return (
              <button
                key={c.categoryId}
                type="button"
                onClick={() => onSelect(active ? "" : String(c.categoryId))}
                aria-pressed={active}
                className={`flex w-24 flex-shrink-0 flex-col items-center gap-2 rounded-xl border bg-white p-3 transition hover:border-[var(--color-primary)]/50 hover:shadow-sm ${
                  active ? "border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20" : "border-slate-200/80"
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                  {c.imageUrl ? (
                    <img src={c.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <Boxes className="h-6 w-6" />
                  )}
                </div>
                <span className="line-clamp-2 text-center text-xs font-medium text-slate-700">
                  {c.categoryName}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default QuickCategories;
