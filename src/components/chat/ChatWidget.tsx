import { useEffect, useRef } from "react";
import { MessageCircle, X } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useChatPanel } from "../../context/ChatContext";
import { useUnreadCount } from "../../hooks/useChat";
import { customerThreadApi } from "../../lib/chatApi";
import { ChatThread } from "./ChatThread";

/** Opens the chat, or the login page first for guests (the chat is then open when they come back). */
export function useOpenChat() {
  const { status } = useAuth();
  const { setOpen } = useChatPanel();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  return () => {
    setOpen(true);
    if (status === "unauthenticated") navigate("/login", { state: { from: pathname + search } });
  };
}

/** Staff accounts without the customer role answer from the admin site instead. */
export function useCanChat() {
  const { status, session } = useAuth();
  return status === "unauthenticated" || (session?.user.roles.includes("ROLE_CUSTOMER") ?? false);
}

export function ChatWidget() {
  const { session } = useAuth();
  const { open, setOpen, viewingProduct } = useChatPanel();
  const isCustomer = session?.user.roles.includes("ROLE_CUSTOMER") ?? false;
  const unread = useUnreadCount("CUSTOMER", isCustomer);
  const canChat = useCanChat();
  const openChat = useOpenChat();
  const { pathname } = useLocation();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const showPanel = open && isCustomer;

  const close = () => {
    setOpen(false);
    // The button is only rendered once the panel is gone.
    requestAnimationFrame(() => buttonRef.current?.focus());
  };

  // A guest who opened the chat but left the login page should not get it open on a later login.
  useEffect(() => {
    if (open && !session) setOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  if (!canChat) return null;

  if (!showPanel) {
    return (
      <button
        ref={buttonRef}
        type="button"
        onClick={openChat}
        aria-label={unread > 0 ? `Chat với shop, ${unread} tin chưa đọc` : "Chat với shop"}
        // The cart page has a fixed bar at the bottom on small screens.
        className={`fixed right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-lg transition hover:scale-105 ${
          pathname === "/cart" ? "bottom-32 sm:bottom-4" : "bottom-4"
        }`}
      >
        <MessageCircle className="h-6 w-6" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 min-w-6 rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-bold">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
    );
  }

  return (
    <section
      role="dialog"
      aria-label="Chat với shop"
      onKeyDown={(e) => { if (e.key === "Escape") close(); }}
      className="fixed inset-x-0 bottom-0 z-[55] flex h-[85dvh] flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:h-[36rem] sm:max-h-[calc(100dvh-6rem)] sm:w-96 sm:rounded-2xl"
    >
      <header className="flex items-center justify-between bg-[var(--color-primary)] px-4 py-3 text-white">
        <h2 className="flex items-center gap-2 font-semibold">
          <MessageCircle className="h-5 w-5" /> Chat với shop
        </h2>
        <button type="button" onClick={close} aria-label="Đóng chat" className="rounded-full p-1.5 hover:bg-white/20">
          <X className="h-5 w-5" />
        </button>
      </header>
      <ChatThread
        key={session?.user.username}
        api={customerThreadApi}
        side="CUSTOMER"
        viewingProduct={viewingProduct}
        emptyText="Bạn cần tư vấn gì? Nhắn cho shop nhé."
      />
    </section>
  );
}
