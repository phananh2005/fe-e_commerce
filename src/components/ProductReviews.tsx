import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MessageSquareText, Pencil } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import * as customerApi from "../lib/customerApi";
import type { MyProductReview, ProductReview } from "../lib/customerApi";
import { formatDateTime } from "../lib/format";
import { translateError } from "../lib/i18n";
import { cn } from "../lib/utils";
import { StarInput, StarRating } from "./StarRating";

const PAGE_SIZE = 10;
const MAX_COMMENT = 2000;
const RATING_FILTERS = [0, 5, 4, 3, 2, 1];

interface Props {
  productUuid: string;
  averageRating: number;
  reviewCount: number;
  /** Called after the current user creates/updates a review (parent refreshes the rating summary). */
  onChanged?: () => void;
}

function ReviewItem({ review }: { review: ProductReview }) {
  const edited = review.modifiedAt && review.modifiedAt !== review.createdAt;
  return (
    <li className="border-b border-slate-100 py-4 last:border-0">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-sm font-bold uppercase text-[var(--color-primary)]">
          {review.reviewerName?.charAt(0) || "?"}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-800">{review.reviewerName}</p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <StarRating value={review.rating} starClassName="h-3.5 w-3.5" />
            <span>{formatDateTime(review.createdAt)}</span>
            {edited && <span>(đã chỉnh sửa)</span>}
          </div>
        </div>
      </div>
      {review.comment && (
        <p className="mt-2 whitespace-pre-line break-words pl-12 text-sm leading-relaxed text-slate-700">
          {review.comment}
        </p>
      )}
    </li>
  );
}

function ReviewForm({
  initial,
  submitting,
  onSubmit,
  onCancel,
}: {
  initial?: ProductReview | null;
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
      <p className="text-sm font-semibold text-slate-800">
        {initial ? "Sửa đánh giá của bạn" : "Viết đánh giá"}
      </p>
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

export function ProductReviews({ productUuid, averageRating, reviewCount, onChanged }: Props) {
  const { status, session } = useAuth();
  const toast = useToast();
  const token = session?.tokens?.accessToken;
  const isCustomer = !!session?.user?.roles?.some((r) => r.endsWith("CUSTOMER"));

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [filterTotal, setFilterTotal] = useState(0);
  const [ratingFilter, setRatingFilter] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [mine, setMine] = useState<MyProductReview | null>(null);
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const requestId = useRef(0);

  const loadReviews = useCallback(
    async (pageNumber: number) => {
      const id = ++requestId.current;
      setLoading(true);
      setLoadError(false);
      try {
        const res = await customerApi.getProductReviews(productUuid, {
          rating: ratingFilter || undefined,
          page: pageNumber,
          size: PAGE_SIZE,
        });
        if (id !== requestId.current) return;
        setReviews((prev) => (pageNumber === 0 ? res.content : [...prev, ...res.content]));
        setTotalPages(res.totalPages);
        setFilterTotal(res.totalElements);
        setPage(pageNumber);
      } catch {
        if (id === requestId.current) setLoadError(true);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [productUuid, ratingFilter],
  );

  useEffect(() => {
    void loadReviews(0);
  }, [loadReviews]);

  const loadMine = useCallback(async () => {
    if (!token || !isCustomer) {
      setMine(null);
      return;
    }
    try {
      setMine(await customerApi.getMyReview(token, productUuid));
    } catch {
      setMine(null);
    }
  }, [token, isCustomer, productUuid]);

  useEffect(() => {
    void loadMine();
  }, [loadMine]);

  const handleSubmit = async (rating: number, comment: string) => {
    if (!token) return;
    setSubmitting(true);
    try {
      const payload = { rating, comment: comment || undefined };
      if (mine?.review) {
        await customerApi.updateReview(token, productUuid, payload);
        toast.show("Đã cập nhật đánh giá");
      } else {
        await customerApi.createReview(token, productUuid, payload);
        toast.show("Cảm ơn bạn đã đánh giá sản phẩm!");
      }
      setEditing(false);
      await Promise.all([loadMine(), loadReviews(0)]);
      onChanged?.();
    } catch (err) {
      toast.show(translateError(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const renderMine = () => {
    if (status !== "authenticated") {
      return (
        <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          <Link to="/login" state={{ from: `/products/${productUuid}` }} className="font-semibold text-[var(--color-primary)] hover:underline">
            Đăng nhập
          </Link>{" "}
          để viết đánh giá cho sản phẩm đã mua.
        </p>
      );
    }
    if (!isCustomer || !mine) return null;

    if (mine.review && !editing) {
      return (
        <div className="rounded-2xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/5 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-800">Đánh giá của bạn</p>
            <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 text-sm font-medium text-[var(--color-primary)] hover:underline">
              <Pencil className="h-3.5 w-3.5" /> Sửa
            </button>
          </div>
          <StarRating value={mine.review.rating} className="mt-2" />
          {mine.review.comment && (
            <p className="mt-2 whitespace-pre-line break-words text-sm text-slate-700">{mine.review.comment}</p>
          )}
        </div>
      );
    }
    if (mine.review && editing) {
      return <ReviewForm initial={mine.review} submitting={submitting} onSubmit={handleSubmit} onCancel={() => setEditing(false)} />;
    }
    if (mine.canReview) {
      return <ReviewForm submitting={submitting} onSubmit={handleSubmit} />;
    }
    return (
      <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
        Chỉ khách hàng đã nhận hàng thành công mới có thể đánh giá sản phẩm này.
      </p>
    );
  };

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 p-4">
        <div className="text-center">
          <div className="text-4xl font-extrabold text-slate-900">{averageRating.toFixed(1)}</div>
          <div className="text-xs text-slate-500">trên 5</div>
        </div>
        <div>
          <StarRating value={averageRating} starClassName="h-5 w-5" />
          <p className="mt-1 text-sm text-slate-500">{reviewCount.toLocaleString("vi-VN")} đánh giá</p>
        </div>
      </div>

      {renderMine()}

      {/* Filter by stars */}
      {reviewCount > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo số sao">
          {RATING_FILTERS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={ratingFilter === r}
              onClick={() => setRatingFilter(r)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                ratingFilter === r
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-[var(--color-primary)]/50",
              )}
            >
              {r === 0 ? "Tất cả" : `${r} sao`}
            </button>
          ))}
        </div>
      )}

      {/* List */}
      {loadError ? (
        <p className="text-sm text-red-600">
          Không thể tải đánh giá.{" "}
          <button type="button" onClick={() => void loadReviews(0)} className="font-medium underline">Thử lại</button>
        </p>
      ) : !loading && reviews.length === 0 ? (
        <div className="py-8 text-center text-slate-500">
          <MessageSquareText className="mx-auto mb-3 h-10 w-10 text-slate-300" strokeWidth={1.5} />
          <p className="text-sm">
            {ratingFilter ? `Chưa có đánh giá ${ratingFilter} sao.` : "Chưa có đánh giá nào cho sản phẩm này."}
          </p>
        </div>
      ) : (
        <>
          <ul aria-label={`${filterTotal} đánh giá`}>
            {reviews.map((r) => <ReviewItem key={r.reviewUuid} review={r} />)}
          </ul>
          {loading && (
            <div className="flex justify-center py-3">
              <span role="status" aria-label="Đang tải" className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
            </div>
          )}
          {!loading && page < totalPages - 1 && (
            <div className="flex justify-center">
              <button type="button" onClick={() => void loadReviews(page + 1)} className="btn-secondary">
                Xem thêm đánh giá
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ProductReviews;
