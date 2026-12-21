import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MessageSquareText, PackageCheck, Pencil } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import * as customerApi from "../../lib/customerApi";
import type { MyReviewItem, PendingReviewItem } from "../../lib/customerApi";
import { formatDateTime } from "../../lib/format";
import { cn } from "../../lib/utils";
import { StarRating } from "../../components/StarRating";
import { ReviewModal, type ReviewTarget } from "../../components/ReviewModal";

const PAGE_SIZE = 10;

type Tab = "pending" | "reviewed";

interface ListState<T> {
  items: T[];
  page: number;
  totalPages: number;
  total: number;
  loading: boolean;
  error: boolean;
}

const emptyList = <T,>(): ListState<T> => ({ items: [], page: 0, totalPages: 0, total: 0, loading: true, error: false });

/** Loads one paged list (pending or reviewed) with "load more" support. */
function usePagedList<T>(fetchPage: (token: string, page: number) => Promise<customerApi.PageResult<T>>, token?: string) {
  const [state, setState] = useState<ListState<T>>(emptyList<T>());
  const requestId = useRef(0);

  const load = useCallback(
    async (page: number) => {
      if (!token) return;
      const id = ++requestId.current;
      setState((s) => ({ ...s, loading: true, error: false }));
      try {
        const res = await fetchPage(token, page);
        if (id !== requestId.current) return;
        setState((s) => ({
          items: page === 0 ? res.content : [...s.items, ...res.content],
          page,
          totalPages: res.totalPages,
          total: res.totalElements,
          loading: false,
          error: false,
        }));
      } catch {
        if (id === requestId.current) setState((s) => ({ ...s, loading: false, error: true }));
      }
    },
    [token, fetchPage],
  );

  useEffect(() => {
    void load(0);
  }, [load]);

  return { ...state, reload: () => load(0), loadMore: () => load(state.page + 1) };
}

const fetchPending = (token: string, page: number) => customerApi.getPendingReviews(token, page, PAGE_SIZE);
const fetchReviewed = (token: string, page: number) => customerApi.getMyReviews(token, page, PAGE_SIZE);

function ListFooter({ loading, error, hasMore, onRetry, onMore }: {
  loading: boolean; error: boolean; hasMore: boolean; onRetry: () => void; onMore: () => void;
}) {
  if (error) {
    return (
      <p className="py-4 text-center text-sm text-red-600">
        Không tải được dữ liệu.{" "}
        <button type="button" onClick={onRetry} className="font-medium underline">Thử lại</button>
      </p>
    );
  }
  if (loading) {
    return (
      <div className="flex justify-center py-4">
        <span role="status" aria-label="Đang tải" className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
      </div>
    );
  }
  if (hasMore) {
    return (
      <div className="flex justify-center py-4">
        <button type="button" onClick={onMore} className="btn-secondary">Xem thêm</button>
      </div>
    );
  }
  return null;
}

function EmptyState({ icon: Icon, title, hint }: { icon: typeof PackageCheck; title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <Icon className="h-14 w-14 text-slate-300" strokeWidth={1.25} />
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{hint}</p>
    </div>
  );
}

function ProductThumb({ src, alt }: { src?: string | null; alt: string }) {
  return src ? (
    <img src={src} alt={alt} className="h-16 w-16 shrink-0 rounded-lg border border-slate-100 object-cover" />
  ) : (
    <div className="h-16 w-16 shrink-0 rounded-lg bg-slate-100" />
  );
}

export function MyReviewsPage() {
  const { session } = useAuth();
  const token = session?.tokens?.accessToken;
  const [tab, setTab] = useState<Tab>("pending");
  const [target, setTarget] = useState<ReviewTarget | null>(null);

  const pending = usePagedList<PendingReviewItem>(fetchPending, token);
  const reviewed = usePagedList<MyReviewItem>(fetchReviewed, token);

  // After a create/update both lists may change (item leaves "pending", appears/moves in "reviewed").
  const handleSaved = () => {
    void pending.reload();
    void reviewed.reload();
  };

  const tabs: { key: Tab; label: string; count: number; loading: boolean }[] = [
    { key: "pending", label: "Chờ đánh giá", count: pending.total, loading: pending.loading && pending.items.length === 0 },
    { key: "reviewed", label: "Đã đánh giá", count: reviewed.total, loading: reviewed.loading && reviewed.items.length === 0 },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">Đánh giá của tôi</h1>
      <p className="mt-1 text-sm text-slate-500">Đánh giá các sản phẩm bạn đã nhận để giúp người mua khác lựa chọn tốt hơn.</p>

      <div role="tablist" aria-label="Đánh giá của tôi" className="mt-6 flex border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`tab-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`panel-${t.key}`}
            onClick={() => setTab(t.key)}
            className={cn(
              "-mb-px border-b-2 px-4 py-3 text-sm transition",
              tab === t.key
                ? "border-[var(--color-primary)] font-semibold text-[var(--color-primary)]"
                : "border-transparent font-medium text-slate-500 hover:text-slate-700",
            )}
          >
            {t.label}
            {!t.loading && (
              <span className={cn("ml-2 rounded-full px-2 py-0.5 text-xs", tab === t.key ? "bg-[var(--color-primary)]/10" : "bg-slate-100")}>
                {t.count.toLocaleString("vi-VN")}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "pending" ? (
        <section role="tabpanel" id="panel-pending" aria-labelledby="tab-pending" className="pt-4">
          {!pending.loading && !pending.error && pending.items.length === 0 ? (
            <EmptyState icon={PackageCheck} title="Không có sản phẩm chờ đánh giá" hint="Sản phẩm sẽ xuất hiện ở đây sau khi đơn hàng được giao thành công." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {pending.items.map((item) => (
                <li key={item.productUuid} className="flex flex-wrap items-center gap-4 py-4">
                  <ProductThumb src={item.avatarUrl} alt={item.productName} />
                  <div className="min-w-0 flex-1">
                    <Link to={`/products/${item.productUuid}`} className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-[var(--color-primary)]">
                      {item.productName}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">
                      Giao thành công {formatDateTime(item.deliveredAt)} ·{" "}
                      <Link to={`/orders/${item.orderUuid}`} className="hover:underline">
                        Đơn #{item.orderUuid.substring(0, 8).toUpperCase()}
                      </Link>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTarget({ productUuid: item.productUuid, productName: item.productName, avatarUrl: item.avatarUrl })}
                    className="btn-primary"
                  >
                    Viết đánh giá
                  </button>
                </li>
              ))}
            </ul>
          )}
          <ListFooter
            loading={pending.loading}
            error={pending.error}
            hasMore={pending.page < pending.totalPages - 1}
            onRetry={() => void pending.reload()}
            onMore={() => void pending.loadMore()}
          />
        </section>
      ) : (
        <section role="tabpanel" id="panel-reviewed" aria-labelledby="tab-reviewed" className="pt-4">
          {!reviewed.loading && !reviewed.error && reviewed.items.length === 0 ? (
            <EmptyState icon={MessageSquareText} title="Bạn chưa viết đánh giá nào" hint="Các đánh giá bạn đã viết sẽ hiển thị ở đây." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {reviewed.items.map((item) => {
                const edited = item.modifiedAt && item.modifiedAt !== item.createdAt;
                return (
                  <li key={item.reviewUuid} className="flex gap-4 py-4">
                    <ProductThumb src={item.avatarUrl} alt={item.productName} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <Link to={`/products/${item.productUuid}#reviews`} className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-[var(--color-primary)]">
                          {item.productName}
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            setTarget({
                              productUuid: item.productUuid,
                              productName: item.productName,
                              avatarUrl: item.avatarUrl,
                              initial: { rating: item.rating, comment: item.comment },
                            })
                          }
                          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[var(--color-primary)] hover:underline"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Sửa
                        </button>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <StarRating value={item.rating} starClassName="h-3.5 w-3.5" />
                        <span>{formatDateTime(edited ? item.modifiedAt : item.createdAt)}</span>
                        {edited && <span>(đã chỉnh sửa)</span>}
                      </div>
                      {item.comment ? (
                        <p className="mt-2 whitespace-pre-line break-words text-sm text-slate-700">{item.comment}</p>
                      ) : (
                        <p className="mt-2 text-sm italic text-slate-400">Không có bình luận</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <ListFooter
            loading={reviewed.loading}
            error={reviewed.error}
            hasMore={reviewed.page < reviewed.totalPages - 1}
            onRetry={() => void reviewed.reload()}
            onMore={() => void reviewed.loadMore()}
          />
        </section>
      )}

      <ReviewModal target={target} onClose={() => setTarget(null)} onSaved={handleSaved} />
    </div>
  );
}

export default MyReviewsPage;
