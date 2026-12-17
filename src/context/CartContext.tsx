import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as customerApi from "../lib/customerApi";
import type { CartApiItem } from "../lib/customerApi";
import { useAuth } from "./AuthContext";

interface CartContextValue {
  count: number;
  items: CartApiItem[];
  setCount: (n: number) => void;
  refresh: () => Promise<void>;
}

const CartContext = createContext<CartContextValue>({
  count: 0,
  items: [],
  setCount: () => {},
  refresh: async () => {},
});

export function CartProvider({ children }: { children: ReactNode }) {
  const token = useAuth().session?.tokens?.accessToken;
  const [count, setCount] = useState(0);
  const [items, setItems] = useState<CartApiItem[]>([]);

  const refresh = useCallback(async () => {
    const fetched = token ? await customerApi.getCartItems(token) : null;
    const next = fetched ?? [];
    setItems(next);
    setCount(next.reduce((sum, item) => sum + (item.cartItemQuantity ?? 0), 0));
  }, [token]);

  // Reload whenever the signed-in user changes (login, logout, token refresh).
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(() => ({ count, items, setCount, refresh }), [count, items, refresh]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
