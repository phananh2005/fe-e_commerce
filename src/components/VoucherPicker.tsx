import { useEffect, useState } from "react";
import { TicketPercent, X } from "lucide-react";
import { getAvailableVouchers, type CustomerVoucher } from "../lib/customerApi";
import { formatCurrency, formatDateTime } from "../lib/format";

export interface AppliedVoucher {
  code: string;
  discountAmount: number;
}

interface VoucherPickerProps {
  token?: string;
  /** Items total, without shipping. */
  orderAmount: number;
  applied: AppliedVoucher | null;
  error: string;
  applying: boolean;
  onApply: (code: string) => void;
  onRemove: () => void;
}

function describe(v: CustomerVoucher) {
  if (v.type === "FIXED") return `Giảm ${formatCurrency(v.value)}`;
  return `Giảm ${v.value}%${v.maxDiscount ? `, tối đa ${formatCurrency(v.maxDiscount)}` : ""}`;
}

export function VoucherPicker({ token, orderAmount, applied, error, applying, onApply, onRemove }: VoucherPickerProps) {
  const [code, setCode] = useState("");
  const [vouchers, setVouchers] = useState<CustomerVoucher[]>([]);

  useEffect(() => {
    if (!token || orderAmount <= 0) return;
    let active = true;
    getAvailableVouchers(token, orderAmount)
      .then((list) => { if (active) setVouchers(list); })
      .catch(() => { if (active) setVouchers([]); }); // a code can still be typed in
    return () => { active = false; };
  }, [token, orderAmount]);

  return (
    <section className="card p-4">
      <h2 className="flex items-center gap-2 font-semibold">
        <TicketPercent className="h-5 w-5 text-[var(--color-primary)]" /> Mã giảm giá
      </h2>

      {applied ? (
        <div className="mt-3 flex items-center justify-between rounded-2xl border border-[var(--color-primary)] bg-[var(--color-primary)]/5 p-3 text-sm">
          <span>
            <span className="font-semibold">{applied.code}</span> · giảm {formatCurrency(applied.discountAmount)}
          </span>
          <button type="button" onClick={onRemove} aria-label="Bỏ mã giảm giá" className="rounded-full p-1 text-slate-500 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (code.trim()) onApply(code.trim());
            }}
          >
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Nhập mã giảm giá"
              aria-label="Mã giảm giá"
              maxLength={50}
              className="input min-w-0 flex-1"
            />
            <button type="submit" disabled={applying || !code.trim()} className="btn-primary px-4 py-2 text-sm">
              {applying ? "Đang áp dụng..." : "Áp dụng"}
            </button>
          </form>

          {vouchers.length > 0 && (
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
              {vouchers.map((v) => (
                <li key={v.code} className={`flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3 ${v.eligible ? "" : "opacity-60"}`}>
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">{v.code} · {describe(v)}</p>
                    {v.description && <p className="text-slate-600">{v.description}</p>}
                    <p className="text-xs text-slate-500">
                      {v.minOrderValue > 0 && `Đơn từ ${formatCurrency(v.minOrderValue)} · `}HSD {formatDateTime(v.endAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!v.eligible || applying}
                    onClick={() => onApply(v.code)}
                    className="shrink-0 text-sm font-semibold text-[var(--color-primary)] disabled:text-slate-400"
                  >
                    {v.eligible ? "Dùng" : "Chưa đủ"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-[var(--color-destructive)]">{error}</p>}
    </section>
  );
}
