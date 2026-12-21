import { useState } from "react";
import { StarInput } from "./StarRating";

const MAX_COMMENT = 2000;

/** Star picker + comment box shared by the product page, the review modal and "Đánh giá của tôi". */
export function ReviewForm({
  initial,
  submitting,
  onSubmit,
  onCancel,
  hideTitle,
}: {
  initial?: { rating: number; comment?: string | null } | null;
  /** Hide the "Viết/Sửa đánh giá" heading (e.g. inside a modal that already has a title). */
  hideTitle?: boolean;
  submitting: boolean;
  onSubmit: (rating: number, comment: string) => void;
  onCancel?: () => void;
}) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [comment, setComment] = useState(initial?.comment ?? "");

  return (
    <form
      className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (rating >= 1) onSubmit(rating, comment.trim());
      }}
    >
      {!hideTitle && (
        <p className="text-sm font-semibold text-slate-800">
          {initial ? "Sửa đánh giá của bạn" : "Viết đánh giá"}
        </p>
      )}
      <StarInput value={rating} onChange={setRating} disabled={submitting} />
      <div>
        <label htmlFor="review-comment" className="sr-only">Nhận xét</label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT))}
          rows={4}
          disabled={submitting}
          placeholder="Chia sẻ cảm nhận của bạn về sản phẩm (không bắt buộc)"
          className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary)]/10"
        />
        <p className="text-right text-xs text-slate-400">{comment.length}/{MAX_COMMENT}</p>
      </div>
      <div className="flex justify-end gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={submitting} className="btn-secondary">
            Hủy
          </button>
        )}
        <button type="submit" disabled={submitting || rating < 1} className="btn-primary">
          {submitting ? "Đang gửi..." : initial ? "Cập nhật" : "Gửi đánh giá"}
        </button>
      </div>
    </form>
  );
}
