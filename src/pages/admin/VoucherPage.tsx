import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Eye, Plus, Power, RefreshCw, TicketPercent } from "lucide-react";
import { CrudPageTemplate } from "../../components/CrudPageTemplate";
import { Modal } from "../../components/Modal";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDebounce } from "../../hooks/useDebounce";
import {
  createVoucher,
  searchVouchers,
  updateVoucher,
  updateVoucherStatus,
  type PageResult,
  type Voucher,
  type VoucherType,
} from "../../lib/adminApi";
import { formatCurrency, formatDateTime } from "../../lib/format";
import { translateError } from "../../lib/i18n";

const FIELD =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary)]/10 disabled:bg-slate-50 disabled:text-slate-500";

const EMPTY_FORM = {
  code: "",
  description: "",
  type: "PERCENT" as VoucherType,
  value: "",
  maxDiscount: "",
  minOrderValue: "0",
  usageLimit: "100",
  perUserLimit: "1",
  startAt: "",
  endAt: "",
};

function toForm(v: Voucher): typeof EMPTY_FORM {
  return {
    code: v.code,
    description: v.description ?? "",
    type: v.type,
    value: String(v.value),
    maxDiscount: v.maxDiscount == null ? "" : String(v.maxDiscount),
    minOrderValue: String(v.minOrderValue),
    usageLimit: String(v.usageLimit),
    perUserLimit: String(v.perUserLimit),
    startAt: v.startAt.slice(0, 16),
    endAt: v.endAt.slice(0, 16),
  };
}

function statusOf(v: Voucher) {
  if (!v.isEnabled) return { label: "Đã tắt", style: "bg-rose-50 text-rose-700" };
  if (new Date(v.endAt) <= new Date()) return { label: "Hết hạn", style: "bg-slate-100 text-slate-700" };
  if (v.usedCount >= v.usageLimit) return { label: "Hết lượt", style: "bg-slate-100 text-slate-700" };
  if (new Date(v.startAt) > new Date()) return { label: "Sắp diễn ra", style: "bg-amber-50 text-amber-700" };
  return { label: "Đang chạy", style: "bg-emerald-50 text-emerald-700" };
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-slate-900">{label}</span>
      {children}
    </label>
  );
}

export function VoucherPage() {
  const { session } = useAuth();
  const token = session?.tokens.accessToken;
  const toast = useToast();

  const [code, setCode] = useState("");
  const debouncedCode = useDebounce(code, 500);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [page, setPage] = useState(0);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortType, setSortType] = useState<"asc" | "desc">("desc");
  const [refreshTick, setRefreshTick] = useState(0);
  const [result, setResult] = useState<PageResult<Voucher> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Voucher | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(() => setRefreshTick((t) => t + 1), []);
  const set = (patch: Partial<typeof EMPTY_FORM>) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    if (!token) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await searchVouchers(token, { code: debouncedCode.trim() || undefined, enabled, page, size: 10, sortBy, sortType });
        if (active) setResult(data);
      } catch (e) {
        if (active) setError(translateError(e));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [token, debouncedCode, enabled, page, sortBy, sortType, refreshTick]);

  const handleSort = (key: string) => {
    setSortType(sortBy === key && sortType === "desc" ? "asc" : "desc");
    setSortBy(key);
    setPage(0);
  };

  const openForm = useCallback((voucher: Voucher | null) => {
    setEditing(voucher);
    setForm(voucher ? toForm(voucher) : EMPTY_FORM);
    setModalOpen(true);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (form.endAt <= form.startAt) {
      toast.show("Thời gian kết thúc phải sau thời gian bắt đầu.", "error");
      return;
    }
    const body = {
      description: form.description.trim() || undefined,
      type: form.type,
      value: Number(form.value),
      maxDiscount: form.type === "PERCENT" && form.maxDiscount ? Number(form.maxDiscount) : null,
      minOrderValue: Number(form.minOrderValue),
      usageLimit: Number(form.usageLimit),
      perUserLimit: Number(form.perUserLimit),
      startAt: `${form.startAt}:00`,
      endAt: `${form.endAt}:00`,
    };
    setSaving(true);
    try {
      if (editing) await updateVoucher(token, editing.uuid, body);
      else await createVoucher(token, { ...body, code: form.code.trim() });
      toast.show(editing ? "Cập nhật mã giảm giá thành công" : "Tạo mã giảm giá thành công", "success");
      setModalOpen(false);
      reload();
    } catch (err) {
      toast.show(translateError(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = useCallback(async (v: Voucher) => {
    if (!token) return;
    try {
      await updateVoucherStatus(token, v.uuid, v.isEnabled ? "INACTIVE" : "ACTIVE");
      toast.show(v.isEnabled ? "Đã tắt mã giảm giá" : "Đã bật mã giảm giá", "success");
      reload();
    } catch (err) {
      toast.show(translateError(err), "error");
    }
  }, [token, toast, reload]);

  const rows = useMemo(() => (result?.content ?? []).map((v) => {
    const status = statusOf(v);
    return {
      id: v.uuid,
      code: (
        <div>
          <p className="font-semibold text-slate-950">{v.code}</p>
          <p className="text-xs text-slate-500">{v.description || "-"}</p>
        </div>
      ),
      value: (
        <div>
          <p className="font-medium">{v.type === "PERCENT" ? `${v.value}%` : formatCurrency(v.value)}</p>
          {v.maxDiscount != null && <p className="text-xs text-slate-500">Tối đa {formatCurrency(v.maxDiscount)}</p>}
        </div>
      ),
      minOrderValue: formatCurrency(v.minOrderValue),
      usedCount: `${v.usedCount} / ${v.usageLimit}`,
      endAt: (
        <div className="text-sm">
          <p>{formatDateTime(v.startAt)}</p>
          <p className="text-slate-500">→ {formatDateTime(v.endAt)}</p>
        </div>
      ),
      status: <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.style}`}>{status.label}</span>,
      actions: (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => openForm(v)} className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"><Eye className="h-3.5 w-3.5" /> Chi tiết</button>
          <button type="button" onClick={() => void toggleStatus(v)} className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"><Power className="h-3.5 w-3.5" /> {v.isEnabled ? "Tắt" : "Bật"}</button>
        </div>
      ),
    };
  }), [result, openForm, toggleStatus]);

  return (
    <>
      <CrudPageTemplate
        header={{ title: "Quản lý mã giảm giá", description: "Tạo và theo dõi lượt dùng mã giảm giá.", icon: <TicketPercent className="h-5 w-5" /> }}
        searchInput={
          <div className="flex w-full flex-col items-center gap-4 lg:flex-row">
            <input
              value={code}
              onChange={(e) => { setPage(0); setCode(e.target.value); }}
              type="search"
              placeholder="Nhập mã giảm giá..."
              className={`${FIELD} lg:w-80`}
            />
            <select
              value={enabled === null ? "" : String(enabled)}
              onChange={(e) => { setPage(0); setEnabled(e.target.value === "" ? null : e.target.value === "true"); }}
              aria-label="Trạng thái"
              className={`${FIELD} lg:w-48`}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="true">Đang bật</option>
              <option value="false">Đã tắt</option>
            </select>
            <button type="button" onClick={() => openForm(null)} className="btn-primary inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-3 text-sm lg:ml-auto">
              <Plus className="h-4 w-4" /> Tạo mã giảm giá
            </button>
          </div>
        }
        columns={[
          { key: "code", label: "Mã", sortable: true },
          { key: "value", label: "Mức giảm" },
          { key: "minOrderValue", label: "Đơn tối thiểu", sortable: true },
          { key: "usedCount", label: "Đã dùng", sortable: true },
          { key: "endAt", label: "Thời gian", sortable: true },
          { key: "status", label: "Trạng thái" },
          { key: "actions", label: "Hành động" },
        ]}
        rows={rows}
        sortBy={sortBy}
        sortType={sortType}
        onSort={handleSort}
        page={page}
        totalPages={result?.page?.totalPages ?? 0}
        totalElements={result?.page?.totalElements ?? 0}
        loading={loading}
        error={error}
        onPageChange={setPage}
        onRefresh={reload}
      />

      <Modal className="max-w-3xl" open={modalOpen} onClose={() => !saving && setModalOpen(false)} title={editing ? `Mã giảm giá ${editing.code}` : "Tạo mã giảm giá"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mã *">
              <input required disabled={!!editing} pattern="[A-Za-z0-9_\-]{3,50}" title="3-50 ký tự: chữ, số, - hoặc _" value={form.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} className={FIELD} />
            </Field>
            <Field label="Loại *">
              <select value={form.type} onChange={(e) => set({ type: e.target.value as VoucherType })} className={FIELD}>
                <option value="PERCENT">Giảm theo %</option>
                <option value="FIXED">Giảm số tiền cố định</option>
              </select>
            </Field>
            <Field label={form.type === "PERCENT" ? "Phần trăm giảm *" : "Số tiền giảm (₫) *"}>
              <input required type="number" min={1} max={form.type === "PERCENT" ? 100 : undefined} step={form.type === "PERCENT" ? "0.01" : "1"} value={form.value} onChange={(e) => set({ value: e.target.value })} className={FIELD} />
            </Field>
            {form.type === "PERCENT" && (
              <Field label="Giảm tối đa (₫)">
                <input type="number" min={1} placeholder="Không giới hạn" value={form.maxDiscount} onChange={(e) => set({ maxDiscount: e.target.value })} className={FIELD} />
              </Field>
            )}
            <Field label="Đơn tối thiểu (₫) *">
              <input required type="number" min={0} value={form.minOrderValue} onChange={(e) => set({ minOrderValue: e.target.value })} className={FIELD} />
            </Field>
            <Field label="Tổng lượt dùng *">
              <input required type="number" min={Math.max(1, editing?.usedCount ?? 1)} value={form.usageLimit} onChange={(e) => set({ usageLimit: e.target.value })} className={FIELD} />
            </Field>
            <Field label="Lượt dùng mỗi khách *">
              <input required type="number" min={1} value={form.perUserLimit} onChange={(e) => set({ perUserLimit: e.target.value })} className={FIELD} />
            </Field>
            <Field label="Bắt đầu *">
              <input required type="datetime-local" value={form.startAt} onChange={(e) => set({ startAt: e.target.value })} className={FIELD} />
            </Field>
            <Field label="Kết thúc *">
              <input required type="datetime-local" value={form.endAt} onChange={(e) => set({ endAt: e.target.value })} className={FIELD} />
            </Field>
          </div>
          <Field label="Mô tả">
            <input maxLength={255} value={form.description} onChange={(e) => set({ description: e.target.value })} className={FIELD} />
          </Field>
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm">
              {saving && <RefreshCw className="h-4 w-4 animate-spin" />} Lưu
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
