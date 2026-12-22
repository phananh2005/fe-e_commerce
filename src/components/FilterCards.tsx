import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProductImage } from "./ProductImage";

export interface FilterCard {
  uuid: string;
  name: string;
  image?: string | null;
}

interface Props {
  /** e.g. "Danh mục" */
  label: string;
  cards: FilterCard[];
  activeUuid: string;
  /** Empty string when the active card is clicked again. */
  onSelect: (uuid: string) => void;
}

const ARROW =
  "absolute top-1/2 z-10 hidden -translate-y-1/2 rounded-full border border-slate-200 bg-white p-2 text-slate-700 shadow-md transition hover:text-[var(--color-primary)] sm:block";

/** A row of cards that filters the product list; hidden until there is something to choose. */
export function FilterCards({ label, cards, activeUuid, onSelect }: Props) {
  const railRef = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  const hasCards = cards.length > 0;

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const measure = () => setOverflows(rail.scrollWidth > rail.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [hasCards, cards.length]);

  // The active card may be off-screen when the page is opened from a link, e.g. a banner.
  useEffect(() => {
    const rail = railRef.current;
    const card = rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!rail || !card) return;
    const railBox = rail.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    if (cardBox.left < railBox.left || cardBox.right > railBox.right) {
      rail.scrollBy({ left: cardBox.left - railBox.left - (railBox.width - cardBox.width) / 2 });
    }
  }, [activeUuid, cards.length]);

  if (!hasCards) return null;

  const scroll = (direction: 1 | -1) =>
    railRef.current?.scrollBy({ left: direction * railRef.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <section aria-label={label} className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
      <h2 className="mb-2 text-sm font-semibold text-slate-700">{label}</h2>
      <div className="relative">
        {overflows && <button type="button" onClick={() => scroll(-1)} aria-label={`Cuộn ${label} sang trái`} className={`${ARROW} -left-4`}>
          <ChevronLeft className="h-4 w-4" />
        </button>}
        {/* The padding leaves room for the ring of the active card. */}
        <div ref={railRef} className="touch-scroll flex gap-3 overflow-x-auto p-0.5">
          {cards.map((c) => {
            const active = c.uuid === activeUuid;
            return (
              <button
                key={c.uuid}
                type="button"
                onClick={() => onSelect(active ? "" : c.uuid)}
                aria-pressed={active}
                className={`flex w-24 flex-shrink-0 flex-col items-center gap-2 rounded-xl border bg-white p-3 transition hover:border-[var(--color-primary)]/50 hover:shadow-sm ${
                  active ? "border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20" : "border-slate-200/80"
                }`}
              >
                {c.image ? (
                  <ProductImage src={c.image} alt="" className="h-12 w-12 rounded-xl" />
                ) : (
                  <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-lg font-bold text-[var(--color-primary)]">
                    {c.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="line-clamp-2 text-center text-xs font-medium text-slate-700">{c.name}</span>
              </button>
            );
          })}
        </div>
        {overflows && <button type="button" onClick={() => scroll(1)} aria-label={`Cuộn ${label} sang phải`} className={`${ARROW} -right-4`}>
          <ChevronRight className="h-4 w-4" />
        </button>}
      </div>
    </section>
  );
}
