import { useCallback, useEffect, useRef, useState } from "react";
import {
  getUnreadCount,
  subscribeToChat,
  type ChatMessage,
  type ChatSender,
  type ChatThreadApi,
} from "../lib/chatApi";
import { translateError } from "../lib/i18n";

/** Unread badge, kept up to date in real time. */
export function useUnreadCount(side: ChatSender, enabled: boolean) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let latest = 0;
    const refresh = () => {
      const id = ++latest;
      getUnreadCount(side)
        .then((n) => { if (id === latest) setCount(n); })
        .catch(() => undefined);
    };
    refresh();
    const unsubscribe = subscribeToChat((change) => {
      if (!change || change.side === side) refresh();
    });
    return () => {
      latest = -1;
      unsubscribe();
      setCount(0);
    };
  }, [side, enabled]);

  return count;
}

/**
 * Messages of one conversation. `api` must be stable; mount a new component (key) to switch conversation.
 * `conversationUuid` limits which changes trigger a reload; the customer side has a single conversation.
 */
export function useChatThread(api: ChatThreadApi, side: ChatSender, conversationUuid?: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [currentProductUuid, setCurrentProductUuid] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [loadingOlder, setLoadingOlder] = useState(false);
  const messagesRef = useRef<ChatMessage[]>([]);
  const latestSync = useRef(0);
  // Kept while the same message is retried, so a lost response cannot send it twice.
  const pendingSend = useRef<{ content: string; productUuid?: string; key: string } | null>(null);

  const update = useCallback((next: ChatMessage[]) => {
    messagesRef.current = next;
    setMessages(next);
  }, []);

  const sync = useCallback(async () => {
    const id = ++latestSync.current;
    try {
      const data = await api.load();
      if (id !== latestSync.current) return;
      const known = new Set(messagesRef.current.map((m) => m.uuid));
      const added = data.messages.filter((m) => !known.has(m.uuid));
      if (known.size > 0 && added.length < data.messages.length) {
        if (added.length > 0) update([...messagesRef.current, ...added]);
      } else {
        // First load, or more than a page arrived while offline: start over from the latest page.
        update(data.messages);
        setHasMore(data.hasMore);
      }
      setCurrentProductUuid(data.currentProductUuid);
      setUnread(data.unreadCount);
      setReady(true);
      setError("");
    } catch (e) {
      if (id === latestSync.current) setError(translateError(e));
    }
  }, [api, update]);

  useEffect(() => {
    void sync();
    const unsubscribe = subscribeToChat((change) => {
      if (!change || (change.side === side && (!conversationUuid || change.conversationUuid === conversationUuid))) void sync();
    });
    return () => {
      latestSync.current = -1;
      unsubscribe();
    };
  }, [sync, side, conversationUuid]);

  // Read = shown in a tab the user is actually looking at.
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (unread === 0 || !last) return;
    const markRead = () => {
      if (document.visibilityState === "visible") api.markRead(last.uuid).catch(() => undefined);
    };
    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [api, messages, unread]);

  const loadOlder = useCallback(async () => {
    const first = messagesRef.current[0];
    if (!first) return;
    setLoadingOlder(true);
    try {
      const data = await api.load(first.uuid);
      if (messagesRef.current[0]?.uuid !== first.uuid) return;
      update([...data.messages, ...messagesRef.current]);
      setHasMore(data.hasMore);
    } catch (e) {
      setError(translateError(e));
    } finally {
      setLoadingOlder(false);
    }
  }, [api, update]);

  /** Rejects when the message was not sent. */
  const send = useCallback(async (content: string, productUuid?: string) => {
    const pending = pendingSend.current;
    if (!pending || pending.content !== content || pending.productUuid !== productUuid) {
      pendingSend.current = { content, productUuid, key: crypto.randomUUID() };
    }
    await api.send(content, productUuid, pendingSend.current!.key);
    pendingSend.current = null;
    await sync();
  }, [api, sync]);

  return { messages, hasMore, currentProductUuid, ready, error, loadingOlder, sync, loadOlder, send };
}
