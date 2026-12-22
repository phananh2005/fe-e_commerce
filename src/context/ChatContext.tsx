import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { ChatProduct } from "../lib/chatApi";

interface ChatContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Product page the customer is on: offered as the subject of the next message. */
  viewingProduct: ChatProduct | null;
  setViewingProduct: (product: ChatProduct | null) => void;
}

const ChatContext = createContext<ChatContextValue>({
  open: false,
  setOpen: () => {},
  viewingProduct: null,
  setViewingProduct: () => {},
});

export function ChatProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [viewingProduct, setViewingProduct] = useState<ChatProduct | null>(null);
  const value = useMemo(() => ({ open, setOpen, viewingProduct, setViewingProduct }), [open, viewingProduct]);
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export const useChatPanel = () => useContext(ChatContext);
