import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import * as customerApi from "../lib/customerApi";
import { translateError } from "../lib/i18n";
import { Modal } from "./Modal";
import { ReviewForm } from "./ReviewForm";

export interface ReviewTarget {
  productUuid: string;
  productName: string;
  avatarUrl?: string | null;
  /** Present when editing an existing review. */
  initial?: { rating: number; comment?: string | null } | null;
}

/** Popup to write or edit a review without leaving the current page. */
export function ReviewModal({
  target,
  onClose,
  onSaved,
}: {
  target: ReviewTarget | null;
  onClose: () => void;
  onSaved: (target: ReviewTarget) => void;
}) {
  const { session } = useAuth();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const token = session?.tokens?.accessToken;
  const editing = !!target?.initial;

  const handleSubmit = async (rating: number, comment: string) => {
    if (!token || !target) return;
    setSubmitting(true);
    try {
      const payload = { rating, comment: comment || undefined };
      if (editing) {
        await customerApi.updateReview(token, target.productUuid, payload);
        toast.show("Đã cập nhật đánh giá");
      } else {
        await customerApi.createReview(token, target.productUuid, payload);
        toast.show("Cảm ơn bạn đã đánh giá sản phẩm!");
      }
      onSaved(target);
      onClose();
    } catch (err) {
      toast.show(translateError(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={!!target}
      title={editing ? "Sửa đánh giá" : "Viết đánh giá"}
      onClose={() => !submitting && onClose()}
      className="max-w-lg"
    >
      {target && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            {target.avatarUrl && (
              <img src={target.avatarUrl} alt="" className="h-14 w-14 shrink-0 rounded-lg border border-slate-100 object-cover" />
            )}
            <p className="line-clamp-2 text-sm font-semibold text-slate-900">{target.productName}</p>
          </div>
          {/* key: reset the form state when switching to another product */}
          <ReviewForm
            key={target.productUuid}
            initial={target.initial}
            submitting={submitting}
            onSubmit={handleSubmit}
            onCancel={onClose}
            hideTitle
          />
        </div>
      )}
    </Modal>
  );
}

export default ReviewModal;
