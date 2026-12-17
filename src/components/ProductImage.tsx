import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "../lib/utils";

interface Props {
  src?: string | null;
  alt: string;
  className?: string;
}

/** Lazy-loaded image with a neutral placeholder when the URL is missing or broken. */
export function ProductImage({ src, alt, className }: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn("flex items-center justify-center bg-slate-100 text-slate-300", className)}
      >
        <ImageOff className="h-1/4 w-1/4 min-h-5 min-w-5" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}
