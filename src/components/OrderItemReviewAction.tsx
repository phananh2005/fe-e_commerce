import { Link } from "react-router-dom";
import { Check, Star } from "lucide-react";

/**
 * Review action for one line of a DELIVERED order: a "Đánh giá" button while the product is
 * still pending, otherwise a "Đã đánh giá" link to the product's reviews. Clicks do not bubble,
 * so it can sit inside a clickable order card.
 */
export function OrderItemReviewAction({
  productUuid,
  pending,
  onReview,
}: {
  productUuid?: string;
  pending: boolean;
  onReview: () => void;
}) {
  if (!productUuid) return null;
  if (pending) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onReview();
        }}
        className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--color-primary)] transition hover:bg-[var(--color-primary)] hover:text-white"
      >
        <Star className="h-3.5 w-3.5" /> Đánh giá
      </button>
    );
  }
  return (
    <Link
      to={`/products/${productUuid}#reviews`}
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
    >
      <Check className="h-3.5 w-3.5" /> Đã đánh giá
    </Link>
  );
}

export default OrderItemReviewAction;
