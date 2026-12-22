import { useState } from "react";
import { cn } from "../lib/utils";

interface Props {
  src?: string | null;
  /** Its first letter is shown when there is no picture. */
  name?: string | null;
  className?: string;
}

/** Decorative: always place it next to the user's name. */
export function UserAvatar({ src, name, className }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && src !== failedSrc) {
    return (
      <img src={src} alt="" loading="lazy" onError={() => setFailedSrc(src)} className={cn("shrink-0 rounded-full object-cover", className)} />
    );
  }
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold uppercase text-[var(--color-primary)]", className)}
    >
      {name?.charAt(0) || "?"}
    </span>
  );
}
