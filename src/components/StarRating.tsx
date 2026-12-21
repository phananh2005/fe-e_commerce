import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "../lib/utils";

const STARS = [1, 2, 3, 4, 5];

/** Read-only stars; supports fractional values (e.g. 4.3 fills 30% of the 5th star). */
export function StarRating({
  value,
  className,
  starClassName = "h-4 w-4",
}: {
  value: number;
  className?: string;
  starClassName?: string;
}) {
  const safe = Math.max(0, Math.min(5, value || 0));
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${safe.toFixed(1)} trên 5 sao`} role="img">
      {STARS.map((s) => {
        const fill = Math.max(0, Math.min(1, safe - (s - 1)));
        return (
          <span key={s} className="relative inline-block">
            <Star className={cn(starClassName, "text-slate-300")} aria-hidden />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={cn(starClassName, "fill-amber-400 text-amber-400")} aria-hidden />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

const LABELS = ["", "Rất tệ", "Tệ", "Bình thường", "Tốt", "Tuyệt vời"];

/** Interactive 1-5 star picker (radio group semantics for keyboard/screen readers). */
export function StarInput({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex items-center gap-3">
      <div role="radiogroup" aria-label="Chọn số sao" className="inline-flex gap-1" onMouseLeave={() => setHover(0)}>
        {STARS.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={value === s}
            aria-label={`${s} sao - ${LABELS[s]}`}
            disabled={disabled}
            onClick={() => onChange(s)}
            onMouseEnter={() => setHover(s)}
            className="rounded p-0.5 transition hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:cursor-not-allowed"
          >
            <Star className={cn("h-7 w-7", s <= shown ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
          </button>
        ))}
      </div>
      <span className="text-sm font-medium text-slate-600">{LABELS[shown]}</span>
    </div>
  );
}

export default StarRating;
