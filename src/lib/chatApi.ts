import { API_BASE_URL, authRequest } from "./api";
import { getStoredAccessToken } from "./authStorage";
import type { PageResult } from "./adminApi";

export type ChatSender = "CUSTOMER" | "STAFF";
export const CHAT_MAX_LENGTH = 2000;

export interface ChatProduct {
  productUuid: string;
  productName: string;
  avatarUrl?: string | null;
}

export interface ChatMessage {
  uuid: string;
  sender: ChatSender;
  /** Username; null for staff messages in the customer's view. */
  senderName: string | null;
  content: string;
  /** Product to show right before this message. */
  product: ChatProduct | null;
  createdAt: string;
}

export interface ChatThreadData {
  /** Oldest first. */
  messages: ChatMessage[];
  hasMore: boolean;
  unreadCount: number;
  /** Product being discussed: sending it again does not show it again. */
  currentProductUuid: string | null;
}

export interface ConversationSummary {
  conversationUuid: string;
  customerUuid: string;
  username: string;
  fullName: string;
  avatarUrl: string | null;
  lastMessage: string;
  lastSender: ChatSender;
  lastMessageAt: string;
  unreadCount: number;
}

/** What a chat window needs, whichever side it is on. */
export interface ChatThreadApi {
  load: (before?: string) => Promise<ChatThreadData>;
  send: (content: string, productUuid: string | undefined, idempotencyKey: string) => Promise<void>;
  markRead: (messageUuid: string) => Promise<void>;
}

// The stored token is the fresh one: the session in React state keeps the token from login.
function call<T>(path: string, options?: Parameters<typeof authRequest>[2]) {
  return authRequest<T>(path, getStoredAccessToken() ?? "", options);
}

function threadApi(base: string): ChatThreadApi {
  return {
    load: (before) => call(`${base}/messages${before ? `?before=${before}` : ""}`),
    send: (content, productUuid, idempotencyKey) =>
      call(`${base}/messages`, {
        method: "POST",
        body: { content, productUuid },
        headers: { "Idempotency-Key": idempotencyKey },
      }),
    markRead: (messageUuid) => call(`${base}/read`, { method: "POST", body: { messageUuid } }),
  };
}

export const customerThreadApi = threadApi("/chat");
export const staffThreadApi = (conversationUuid: string) =>
  threadApi(`/management/chat/conversations/${conversationUuid}`);

/** Customer: unread messages. Staff: conversations with unread messages. */
export async function getUnreadCount(side: ChatSender): Promise<number> {
  const path = side === "CUSTOMER" ? "/chat/unread" : "/management/chat/unread";
  return (await call<{ unreadCount: number }>(path)).unreadCount;
}

export function searchConversations(params: { keyword?: string; unreadOnly?: boolean; page: number; size: number }) {
  const query = new URLSearchParams({ page: String(params.page), size: String(params.size) });
  if (params.keyword) query.set("keyword", params.keyword);
  if (params.unreadOnly) query.set("unreadOnly", "true");
  return call<PageResult<ConversationSummary>>(`/management/chat/conversations?${query}`);
}

// ---- Realtime: the server says which conversation changed, the page reloads it over REST. ----

export interface ChatChange {
  side: ChatSender;
  conversationUuid: string;
}
/** null = just (re)connected, anything may have changed. */
type ChatListener = (change: ChatChange | null) => void;

const SOCKET_URL = `${API_BASE_URL.replace(/^http/, "ws")}/ws/chat`;
const MAX_RETRY_MS = 30_000;

const listeners = new Set<ChatListener>();
let socket: WebSocket | null = null;
let retryTimer: number | undefined;
let attempt = 0;

function connect() {
  const token = getStoredAccessToken();
  if (!token) return;
  const ws = new WebSocket(SOCKET_URL, ["bearer", token]);
  socket = ws;
  ws.onopen = () => {
    attempt = 0;
    listeners.forEach((l) => l(null));
  };
  ws.onmessage = (e) => {
    const change = JSON.parse(e.data as string) as ChatChange;
    listeners.forEach((l) => l(change));
  };
  ws.onclose = () => {
    if (socket !== ws) return;
    socket = null;
    retryTimer = window.setTimeout(retry, Math.min(MAX_RETRY_MS, 1000 * 2 ** attempt++));
  };
}

async function retry() {
  // The browser does not say why a connection was refused. If the token expired, this call renews it.
  await call("/users/my-info").catch(() => undefined);
  if (listeners.size > 0 && !socket) connect();
}

/** All subscribers of a tab share one connection, open while there is at least one of them. */
export function subscribeToChat(listener: ChatListener): () => void {
  listeners.add(listener);
  if (listeners.size === 1) connect();
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    window.clearTimeout(retryTimer);
    attempt = 0;
    const ws = socket;
    socket = null;
    ws?.close();
  };
}
