import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import * as customerApi from "../lib/customerApi";

const PAGE_SIZE = 100;
const MAX_PAGES = 5;

/**
 * Set of product UUIDs the current customer can still review (delivered, not reviewed).
 * Used by the order pages to show "Đánh giá" vs "Đã đánh giá". Skipped when `enabled` is false.
 */
export function usePendingReviews(enabled: boolean) {
  const { session } = useAuth();
  const token = session?.tokens?.accessToken;
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!enabled || !token) return;
    let active = true;
    (async () => {
      const uuids = new Set<string>();
      try {
        for (let page = 0; page < MAX_PAGES; page++) {
          const res = await customerApi.getPendingReviews(token, page, PAGE_SIZE);
          res.content.forEach((item) => uuids.add(item.productUuid));
          if (page >= res.totalPages - 1) break;
        }
      } catch {
        // Not critical: without the list the order pages just hide the review buttons.
      }
      if (active) {
        setPending(uuids);
        setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [enabled, token]);

  const markReviewed = useCallback((productUuid: string) => {
    setPending((prev) => {
      const next = new Set(prev);
      next.delete(productUuid);
      return next;
    });
  }, []);

  return { pending, loaded, markReviewed };
}
