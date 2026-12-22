import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { ChatThread } from "../../components/chat/ChatThread";
import { UserAvatar } from "../../components/UserAvatar";
import { useDebounce } from "../../hooks/useDebounce";
import type { PageResult } from "../../lib/adminApi";
import { searchConversations, staffThreadApi, subscribeToChat, type ConversationSummary } from "../../lib/chatApi";
import { formatDateTime } from "../../lib/format";
import { translateError } from "../../lib/i18n";

const PAGE_SIZE = 20;

export function ChatPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedUuid = searchParams.get("c");
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebounce(keyword, 400);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<PageResult<ConversationSummary> | null>(null);
  const [error, setError] = useState("");
  // Stays available when the open conversation is not in the current list page.
  const [selected, setSelected] = useState<ConversationSummary | null>(null);

  useEffect(() => {
    let latest = 0;
    const load = async () => {
      const id = ++latest;
      try {
        const data = await searchConversations({ keyword: debouncedKeyword.trim() || undefined, unreadOnly, page, size: PAGE_SIZE });
        if (id !== latest) return;
        setResult(data);
        setError("");
      } catch (e) {
        if (id === latest) setError(translateError(e));
      }
    };
    void load();
    const unsubscribe = subscribeToChat((change) => {
      if (!change || change.side === "STAFF") void load();
    });
    return () => {
      latest = -1;
      unsubscribe();
    };
  }, [debouncedKeyword, unreadOnly, page]);

  const conversations = result?.content ?? [];
  const totalPages = result?.page?.totalPages ?? 0;
  const current = conversations.find((c) => c.conversationUuid === selectedUuid)
    ?? (selected?.conversationUuid === selectedUuid ? selected : null);
  const api = useMemo(() => (selectedUuid ? staffThreadApi(selectedUuid) : null), [selectedUuid]);

  const select = (c: ConversationSummary | null) => {
    setSelected(c);
    setSearchParams(c ? { c: c.conversationUuid } : {});
  };

  return (
    <div className="flex h-[calc(100dvh-7rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:h-[calc(100dvh-8rem)] lg:h-[calc(100dvh-9rem)]">
      <section aria-label="Danh sách cuộc trò chuyện" className={`w-full flex-col border-r border-slate-200 md:flex md:w-80 ${selectedUuid ? "hidden" : "flex"}`}>
        <div className="space-y-3 border-b border-slate-200 p-4">
          <input
            type="search"
            value={keyword}
            onChange={(e) => { setPage(0); setKeyword(e.target.value); }}
            placeholder="Tìm khách hàng…"
            aria-label="Tìm khách hàng"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
          />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={unreadOnly} onChange={(e) => { setPage(0); setUnreadOnly(e.target.checked); }} className="accent-[var(--color-primary)]" />
            Chỉ hiện tin chưa đọc
          </label>
        </div>

        <ul className="min-h-0 flex-1 overflow-y-auto">
          {conversations.map((c) => (
            <li key={c.conversationUuid}>
              <button
                type="button"
                onClick={() => select(c)}
                aria-current={c.conversationUuid === selectedUuid}
                className={`flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition ${
                  c.conversationUuid === selectedUuid ? "bg-[var(--color-primary)]/10" : "hover:bg-slate-50"
                }`}
              >
                <UserAvatar src={c.avatarUrl} name={c.fullName} className="h-10 w-10" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">{c.fullName}</span>
                    {c.unreadCount > 0 && (
                      <span aria-label={`${c.unreadCount} tin chưa đọc`} className="shrink-0 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                        {c.unreadCount > 99 ? "99+" : c.unreadCount}
                      </span>
                    )}
                  </span>
                  <span className={`mt-0.5 block truncate text-sm ${c.unreadCount > 0 ? "font-semibold text-slate-800" : "text-slate-500"}`}>
                    {c.lastSender === "STAFF" ? "Shop: " : ""}{c.lastMessage}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">{formatDateTime(c.lastMessageAt)}</span>
                </span>
              </button>
            </li>
          ))}
          {error && <li role="alert" className="p-4 text-sm text-red-600">{error}</li>}
          {result && !error && conversations.length === 0 && (
            <li className="p-8 text-center text-sm text-slate-500">
              {debouncedKeyword || unreadOnly ? "Không có cuộc trò chuyện phù hợp." : "Chưa có khách nào nhắn tin."}
            </li>
          )}
        </ul>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 p-3 text-sm text-slate-600">
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-lg px-3 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-40">Trước</button>
            {page + 1} / {totalPages}
            <button type="button" disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)} className="rounded-lg px-3 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-40">Tiếp</button>
          </div>
        )}
      </section>

      <section aria-label="Cuộc trò chuyện" className={`min-w-0 flex-1 flex-col md:flex ${selectedUuid ? "flex" : "hidden"}`}>
        {api && selectedUuid ? (
          <>
            <header className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
              <button type="button" onClick={() => select(null)} aria-label="Quay lại danh sách" className="rounded-full p-2 hover:bg-slate-100 md:hidden">
                <ArrowLeft className="h-5 w-5" />
              </button>
              {current && <UserAvatar src={current.avatarUrl} name={current.fullName} className="h-10 w-10" />}
              <div className="min-w-0">
                <h2 className="truncate font-semibold text-slate-900">{current?.fullName ?? "Khách hàng"}</h2>
                {current && <p className="truncate text-xs text-slate-500">@{current.username}</p>}
              </div>
            </header>
            <ChatThread key={selectedUuid} api={api} side="STAFF" conversationUuid={selectedUuid} emptyText="Chưa có tin nhắn." />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-slate-500">
            <MessageCircle className="h-12 w-12 text-slate-300" strokeWidth={1.25} />
            Chọn một cuộc trò chuyện để trả lời khách.
          </div>
        )}
      </section>
    </div>
  );
}
