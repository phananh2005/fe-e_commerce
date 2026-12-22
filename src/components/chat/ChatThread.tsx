import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, SendHorizontal, X } from "lucide-react";
import { ProductImage } from "../ProductImage";
import { useToast } from "../../context/ToastContext";
import { useChatThread } from "../../hooks/useChat";
import { CHAT_MAX_LENGTH, type ChatProduct, type ChatSender, type ChatThreadApi } from "../../lib/chatApi";
import { formatDateTime } from "../../lib/format";
import { translateError } from "../../lib/i18n";

interface Props {
  /** Must be stable; use a `key` to switch conversation. */
  api: ChatThreadApi;
  side: ChatSender;
  conversationUuid?: string;
  /** Product to attach to the next message, unless it is already being discussed. */
  viewingProduct?: ChatProduct | null;
  emptyText: string;
}

function ProductInfo({ product, label }: { product: ChatProduct; label: string }) {
  return (
    <>
      <ProductImage src={product.avatarUrl} alt="" className="h-12 w-12 shrink-0 rounded-lg" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-slate-500">{label}</span>
        <span className="line-clamp-2 text-sm font-semibold text-slate-900">{product.productName}</span>
      </span>
    </>
  );
}

export function ChatThread({ api, side, conversationUuid, viewingProduct, emptyText }: Props) {
  const thread = useChatThread(api, side, conversationUuid);
  const toast = useToast();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [dismissedProduct, setDismissedProduct] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const pendingProduct =
    thread.ready &&
    viewingProduct &&
    viewingProduct.productUuid !== thread.currentProductUuid &&
    viewingProduct.productUuid !== dismissedProduct
      ? viewingProduct
      : null;

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const content = draft.trim();
    if (!content || sending || !thread.ready) return;
    setSending(true);
    try {
      await thread.send(content, pendingProduct?.productUuid);
      setDraft("");
      scrollRef.current?.scrollTo({ top: 0 });
    } catch (err) {
      toast.show(translateError(err), "error");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    // isComposing: Enter confirms a word while typing Vietnamese with an input method.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit();
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* column-reverse keeps the view at the newest message, and in place when older ones are added on top. */}
      <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain bg-slate-50 px-4">
        <div role="log" aria-label="Tin nhắn" className="space-y-3 py-4">
          {thread.hasMore && (
            <button
              type="button"
              onClick={() => void thread.loadOlder()}
              disabled={thread.loadingOlder}
              className="mx-auto block rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm hover:text-[var(--color-primary)] disabled:opacity-50"
            >
              {thread.loadingOlder ? "Đang tải…" : "Xem tin nhắn cũ hơn"}
            </button>
          )}
          {thread.messages.map((m) => {
            const mine = m.sender === side;
            return (
              <div key={m.uuid} className="space-y-3">
                {m.product && (
                  <Link
                    to={`/products/${m.product.productUuid}`}
                    target={side === "STAFF" ? "_blank" : undefined}
                    className="mx-auto flex max-w-sm items-center gap-3 rounded-xl border border-[var(--color-primary)]/30 bg-white p-3 transition hover:border-[var(--color-primary)]"
                  >
                    <ProductInfo product={m.product} label={side === "STAFF" ? "Khách cần tư vấn sản phẩm" : "Bạn cần tư vấn sản phẩm"} />
                  </Link>
                )}
                <div className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                  <p
                    className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm [overflow-wrap:anywhere] ${
                      mine ? "bg-[var(--color-primary)] text-white" : "border border-slate-200 bg-white text-slate-800"
                    }`}
                  >
                    {m.content}
                  </p>
                  <span className="mt-1 text-xs text-slate-500">
                    {side === "STAFF" && m.sender === "STAFF" && m.senderName ? `${m.senderName} · ` : ""}
                    {formatDateTime(m.createdAt)}
                  </span>
                </div>
              </div>
            );
          })}
          {thread.ready && thread.messages.length === 0 && (
            <p className="py-10 text-center text-sm text-slate-500">{emptyText}</p>
          )}
          {!thread.ready && !thread.error && (
            <RefreshCw role="status" aria-label="Đang tải tin nhắn" className="mx-auto my-10 h-6 w-6 animate-spin text-slate-400" />
          )}
          {thread.error && (
            <div role="alert" className="text-center text-sm text-red-600">
              {thread.error}{" "}
              <button type="button" onClick={() => void thread.sync()} className="font-semibold underline">Thử lại</button>
            </div>
          )}
        </div>
      </div>

      <form onSubmit={submit} className="border-t border-slate-200 bg-white p-3">
        {pendingProduct && (
          <div className="mb-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2">
            <ProductInfo product={pendingProduct} label="Bạn đang hỏi về sản phẩm" />
            <button
              type="button"
              onClick={() => setDismissedProduct(pendingProduct.productUuid)}
              aria-label="Không gửi kèm sản phẩm này"
              className="shrink-0 rounded-full p-2 text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <textarea
            autoFocus
            rows={2}
            maxLength={CHAT_MAX_LENGTH}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            readOnly={sending}
            aria-label="Nội dung tin nhắn"
            placeholder="Nhập tin nhắn…"
            className="max-h-32 min-w-0 flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2 text-base outline-none focus:border-[var(--color-primary)] sm:text-sm"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending || !thread.ready}
            aria-label="Gửi"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white transition hover:opacity-90 disabled:bg-slate-300"
          >
            <SendHorizontal className="h-5 w-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
