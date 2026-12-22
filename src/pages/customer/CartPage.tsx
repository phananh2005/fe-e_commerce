import React, { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import * as customerApi from "../../lib/customerApi";
import type { CartItem, ShopGroup } from "../../lib/cartTypes";
import { ProductImage } from "../../components/ProductImage";

function groupByShop(items: CartItem[]): ShopGroup[] {
  const map = new Map<string, ShopGroup>();
  items.forEach((it) => {
    const key = it.shopId != null ? String(it.shopId) : "default";
    const shopName = it.shopName || "Cửa hàng của bạn";
    if (!map.has(key)) map.set(key, { shopId: it.shopId, shopName, items: [] });
    map.get(key)!.items.push(it);
  });
  return Array.from(map.values());
}

export default function CartPage() {
  const { status, session } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<CartItem[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status !== "authenticated") {
      navigate("/login", { state: { from: "/cart" } });
      return;
    }

    let mounted = true;
    (async () => {
      setLoading(true);
      const res = await customerApi.getCartItems(session?.tokens?.accessToken);
      if (!mounted) return;
      if (Array.isArray(res)) {
        setItems(res as CartItem[]);
        const initial: Record<string, boolean> = {};
        (res as CartItem[]).forEach((it) => (initial[it.cartItemUuid] = true));
        setSelected(initial);
      } else {
        setItems([]);
      }
      setLoading(false);
    })();

    return () => {
      mounted = false;
    };
  }, [status, session, navigate]);

  const groups = useMemo(() => groupByShop(items), [items]);

  const allSelected = useMemo(
    () => items.length > 0 && items.every((it) => selected[it.cartItemUuid]),
    [items, selected],
  );

  const toggleSelectAll = () => {
    const next: Record<string, boolean> = {};
    if (!allSelected) {
      items.forEach((it) => (next[it.cartItemUuid] = true));
    }
    setSelected(next);
  };

  const updateQuantity = (cartItemUuid: string, qty: number) => {
    // optimistic update
    const prev = items;
    setItems((p) =>
      p.map((it) =>
        it.cartItemUuid === cartItemUuid ? { ...it, cartItemQuantity: qty } : it,
      ),
    );
    // call API
    (async () => {
      if (!session?.tokens?.accessToken) return;
      const it = items.find((i) => i.cartItemUuid === cartItemUuid);
      const variantUuid = it?.currentVariantUuid ?? "";
      const ok = await customerApi.updateCartItem(
        session.tokens.accessToken,
        cartItemUuid,
        variantUuid,
        qty,
      );
      if (!ok) {
        // rollback
        setItems(prev);
        window.alert("Cập nhật số lượng thất bại.");
      }
    })();
  };

  const removeItem = (cartItemUuid: string) => {
    // call API to remove
    (async () => {
      if (!session?.tokens?.accessToken) return;
      const ok = await customerApi.removeCartItems(session.tokens.accessToken, [
        cartItemUuid,
      ]);
      if (ok) {
        setItems((prev) => prev.filter((it) => it.cartItemUuid !== cartItemUuid));
        setSelected((prev) => {
          const n = { ...prev };
          delete n[cartItemUuid];
          return n;
        });
      } else {
        window.alert("Xóa sản phẩm thất bại");
      }
    })();
  };

  const summary = useMemo(() => {
    const selectedItems = items.filter((it) => selected[it.cartItemUuid]);
    const itemsTotal = selectedItems.reduce(
      (s, it) => s + (it.variantPrice ?? 0) * (it.cartItemQuantity ?? 0),
      0,
    );
    const totalQuantity = selectedItems.reduce(
      (s, it) => s + (it.cartItemQuantity ?? 0),
      0,
    );
    const shippingFee = itemsTotal > 0 ? 30000 : 0;
    const grandTotal = itemsTotal + shippingFee;
    return { itemsTotal, shippingFee, grandTotal, totalQuantity };
  }, [items, selected]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <h1 className="text-lg font-semibold">Giỏ hàng</h1>

      {loading ? (
        <div className="mt-4 space-y-4 animate-pulse">
          <div className="h-4 bg-slate-200 rounded w-1/4 mb-6"></div>
          {[1,2].map(i => (
            <div key={i} className="card p-4">
              <div className="h-4 bg-slate-200 rounded w-1/3 mb-4"></div>
              <div className="flex items-center gap-3">
                <div className="h-4 w-4 bg-slate-200 rounded"></div>
                <div className="h-16 w-16 bg-slate-200 rounded-md"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                  <div className="h-3 bg-slate-200 rounded w-1/4"></div>
                  <div className="h-4 bg-slate-200 rounded w-1/4 mt-2"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-12 flex flex-col items-center text-center">
          <svg className="h-32 w-32 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          <h3 className="mt-4 text-lg font-semibold text-slate-900">Giỏ hàng trống</h3>
          <p className="mt-2 text-sm text-slate-500 mb-6">Bạn chưa có sản phẩm nào trong giỏ hàng.</p>
          <a href="/" className="btn-primary">Tiếp tục mua sắm</a>
        </div>
      ) : (
        <>
      <div className="mt-4">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={toggleSelectAll}
          />
          <span>Chọn tất cả</span>
        </label>
      </div>

      <div className="mt-4 space-y-6">
        {groups.map((group) => (
          <div
            key={group.shopId ?? group.shopName}
            className="card p-4"
          >
            <div className="mb-3 text-sm font-semibold">{group.shopName}</div>
            <div className="space-y-3">
              {group.items.map((it) => (
                <div
                  key={it.cartItemUuid}
                  className="flex items-center gap-3 border-b border-slate-100 pb-3"
                >
                  <input
                    type="checkbox"
                    checked={!!selected[it.cartItemUuid]}
                    onChange={() =>
                      setSelected((prev) => ({
                        ...prev,
                        [it.cartItemUuid]: !prev[it.cartItemUuid],
                      }))
                    }
                  />
                  <ProductImage
                    src={it.variantImageUrl}
                    alt={it.productName}
                    className="h-16 w-16 flex-shrink-0 rounded-md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">
                      {it.productName}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {it.variantSkuCode}
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-sm">
                      <div className="text-base font-semibold text-[var(--color-primary)]">
                        ₫{it.variantPrice.toLocaleString("vi-VN")}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            updateQuantity(
                              it.cartItemUuid,
                              Math.max(1, it.cartItemQuantity - 1),
                            )
                          }
                          className="h-8 w-8 rounded border"
                        >
                          -
                        </button>
                        <div className="w-10 text-center">
                          {it.cartItemQuantity}
                        </div>
                        <button
                          onClick={() =>
                            updateQuantity(
                              it.cartItemUuid,
                              Math.min(
                                it.stockQuantity,
                                it.cartItemQuantity + 1,
                              ),
                            )
                          }
                          className="h-8 w-8 rounded border"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <button
                      onClick={() => removeItem(it.cartItemUuid)}
                      className="text-sm text-red-500"
                    >
                      <Trash2 className="inline-block h-4 w-4" /> Xóa
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Sticky bottom summary */}
      <div className="fixed inset-x-0 bottom-0 z-50 bg-white/90 border-t border-slate-200 p-4 backdrop-blur sm:relative sm:bottom-auto sm:bg-transparent sm:border-0">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm">
                Đã chọn:{" "}
                <span className="font-semibold">{summary.totalQuantity}</span>{" "}
                sản phẩm
              </div>
              <div className="text-sm text-slate-500">
                Tạm tính:{" "}
                <span className="font-semibold">
                  ₫{summary.itemsTotal.toLocaleString("vi-VN")}
                </span>
              </div>
              <div className="text-xs text-slate-500">Mã giảm giá được chọn ở bước thanh toán</div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-sm text-slate-500">Tổng</div>
                <div className="text-lg font-semibold">
                  ₫{summary.grandTotal.toLocaleString("vi-VN")}
                </div>
              </div>
              <button
                onClick={async () => {
                  const selectedItemsList = items.filter((it) => selected[it.cartItemUuid]);
                  if (selectedItemsList.length === 0) {
                    window.alert("Vui lòng chọn ít nhất một sản phẩm để thanh toán.");
                    return;
                  }
                  if (!session?.tokens?.accessToken) return;
                  try {
                    const preview = await customerApi.previewOrder(
                      session.tokens.accessToken,
                      selectedItemsList.map((it: any) => ({
                        variantUuid: String(it.variantUuid || it.currentVariantUuid || ""),
                        quantity: it.cartItemQuantity,
                      }))
                    );
                    if (preview) {
                      navigate("/checkout", { state: { selectedItems: selectedItemsList, serverPreview: preview } });
                    }
                  } catch (error: any) {
                    window.alert(error?.message || "Có lỗi xảy ra khi xem trước đơn hàng.");
                  }
                }}
                className="ml-4 btn-primary px-4 py-3 text-sm"
              >
                Mua hàng
              </button>
            </div>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
