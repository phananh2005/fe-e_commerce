import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Images, Pencil, Plus, Power, RefreshCw, Trash2 } from "lucide-react";
import { BannerLinkLabel, BannerLinkPicker, parseBannerLink, type BannerCatalog } from "../../components/BannerLinkPicker";
import { CrudPageTemplate } from "../../components/CrudPageTemplate";
import { Modal } from "../../components/Modal";
import { ProductImage } from "../../components/ProductImage";
import { BANNER_RATIO } from "../../components/PromotionCarousel";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDebounce } from "../../hooks/useDebounce";
import {
  createBanner,
  deleteBanner,
  searchBanners,
  updateBanner,
  updateBannerStatus,
  type Banner,
  type PageResult,
} from "../../lib/adminApi";
import { getBrands, getCategories } from "../../lib/customerApi";
import { formatDateTime } from "../../lib/format";
import { translateError } from "../../lib/i18n";
import { uploadImageToCloudinary } from "../../lib/uploadApi";

const FIELD =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary)]/10";
const LABEL = "mb-1 block text-sm font-semibold text-slate-900";
const ACTION =
  "inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100";

/** Local time in the format of a datetime-local input. */
function nowForInput() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

const emptyForm = () => ({ title: "", imageUrl: "", link: parseBannerLink(null), displayOrder: "0", startAt: nowForInput(), endAt: "" });

function toForm(b: Banner): ReturnType<typeof emptyForm> {
  return {
    title: b.title,
    imageUrl: b.imageUrl,
    link: parseBannerLink(b.linkUrl),
    displayOrder: String(b.displayOrder),
    startAt: b.startAt.slice(0, 16),
    endAt: b.endAt?.slice(0, 16) ?? "",
  };
}

function statusOf(b: Banner) {
  if (!b.isEnabled) return { label: "Đã tắt", style: "bg-rose-50 text-rose-700" };
  if (b.endAt && new Date(b.endAt) <= new Date()) return { label: "Hết hạn", style: "bg-slate-100 text-slate-700" };
  if (new Date(b.startAt) > new Date()) return { label: "Sắp đăng", style: "bg-amber-50 text-amber-700" };
  return { label: "Đang hiển thị", style: "bg-emerald-50 text-emerald-700" };
}

/** Accepts a link copied from this shop and keeps only its path. */
function normalizeLink(value: string) {
  const link = value.trim();
  return link.startsWith(`${window.location.origin}/`) ? link.slice(window.location.origin.length) : link;
}

export function BannerPage() {
  const { session } = useAuth();
  const token = session?.tokens.accessToken;
  const toast = useToast();

  const [title, setTitle] = useState("");
  const debouncedTitle = useDebounce(title, 500);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [page, setPage] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const [result, setResult] = useState<PageResult<Banner> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Banner | null>(null);

  const [catalog, setCatalog] = useState<BannerCatalog | null>(null);
  useEffect(() => {
    let active = true;
    void Promise.all([getBrands(), getCategories()]).then(([brands, categories]) => {
      if (active) setCatalog({ brands, categories });
    });
    return () => { active = false; };
  }, []);

  const reload = useCallback(() => setRefreshTick((t) => t + 1), []);
  const set = (patch: Partial<ReturnType<typeof emptyForm>>) => setForm((f) => ({ ...f, ...patch }));

  const filePreview = useMemo(() => (imageFile ? URL.createObjectURL(imageFile) : null), [imageFile]);
  useEffect(() => () => { if (filePreview) URL.revokeObjectURL(filePreview); }, [filePreview]);
  const preview = filePreview ?? form.imageUrl;

  useEffect(() => {
    if (!token) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await searchBanners(token, { title: debouncedTitle.trim() || undefined, enabled, page, size: 10 });
        if (active) setResult(data);
      } catch (e) {
        if (active) setError(translateError(e));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [token, debouncedTitle, enabled, page, refreshTick]);

  const openForm = useCallback((banner: Banner | null) => {
    setEditing(banner);
    setForm(banner ? toForm(banner) : emptyForm());
    setImageFile(null);
    setModalOpen(true);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const linkUrl = normalizeLink(form.link.url);
    if (!preview) {
      toast.show("Vui lòng chọn ảnh banner.", "error");
      return;
    }
    if (form.link.type !== "none" && !linkUrl) {
      toast.show("Vui lòng chọn nơi banner sẽ mở, hoặc chọn “Không liên kết”.", "error");
      return;
    }
    if (linkUrl && !/^(\/(?![/\\])\S*|https?:\/\/\S+)$/.test(linkUrl)) {
      toast.show("Liên kết phải bắt đầu bằng / hoặc https://", "error");
      return;
    }
    if (form.endAt && form.endAt <= form.startAt) {
      toast.show("Thời gian kết thúc phải sau thời gian bắt đầu.", "error");
      return;
    }
    setSaving(true);
    try {
      let imageUrl = form.imageUrl;
      if (imageFile) {
        try {
          imageUrl = await uploadImageToCloudinary(imageFile, token, "banner");
        } catch {
          toast.show("Tải ảnh lên thất bại, vui lòng thử lại.", "error");
          return;
        }
        // If saving fails, the next attempt reuses the uploaded image.
        setImageFile(null);
        set({ imageUrl });
      }
      const body = {
        title: form.title.trim(),
        imageUrl,
        linkUrl: linkUrl || null,
        displayOrder: Number(form.displayOrder),
        startAt: `${form.startAt}:00`,
        endAt: form.endAt ? `${form.endAt}:00` : null,
      };
      if (editing) await updateBanner(token, editing.uuid, body);
      else await createBanner(token, body);
      toast.show(editing ? "Cập nhật banner thành công" : "Đăng banner thành công");
      setModalOpen(false);
      reload();
    } catch (err) {
      toast.show(translateError(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = useCallback(async (b: Banner) => {
    if (!token) return;
    try {
      await updateBannerStatus(token, b.uuid, b.isEnabled ? "INACTIVE" : "ACTIVE");
      toast.show(b.isEnabled ? "Đã tắt banner" : "Đã bật banner");
      reload();
    } catch (err) {
      toast.show(translateError(err), "error");
    }
  }, [token, toast, reload]);

  const handleDelete = async () => {
    if (!token || !deleting) return;
    setSaving(true);
    try {
      await deleteBanner(token, deleting.uuid);
      toast.show("Đã xóa banner");
      setDeleting(null);
      // Deleting the last row of a page would leave an empty page.
      if (page > 0 && result?.content.length === 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast.show(translateError(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const rows = useMemo(() => (result?.content ?? []).map((b) => {
    const status = statusOf(b);
    return {
      id: b.uuid,
      displayOrder: b.displayOrder,
      title: (
        <div className="flex items-center gap-3">
          <ProductImage key={b.imageUrl} src={b.imageUrl} alt="" className={`w-36 shrink-0 rounded-lg ${BANNER_RATIO}`} />
          <div className="min-w-0">
            <p className="max-w-56 whitespace-normal font-semibold text-slate-950">{b.title}</p>
            <p className="max-w-56 truncate text-xs text-slate-500"><BannerLinkLabel url={b.linkUrl} catalog={catalog} /></p>
          </div>
        </div>
      ),
      period: (
        <div className="text-sm">
          <p>{formatDateTime(b.startAt)}</p>
          <p className="text-slate-500">→ {b.endAt ? formatDateTime(b.endAt) : "Không giới hạn"}</p>
        </div>
      ),
      status: <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${status.style}`}>{status.label}</span>,
      actions: (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => openForm(b)} className={ACTION}><Pencil className="h-3.5 w-3.5" /> Sửa</button>
          <button type="button" onClick={() => void toggleStatus(b)} className={ACTION}><Power className="h-3.5 w-3.5" /> {b.isEnabled ? "Tắt" : "Bật"}</button>
          <button type="button" onClick={() => setDeleting(b)} className={`${ACTION} hover:text-rose-600`}><Trash2 className="h-3.5 w-3.5" /> Xóa</button>
        </div>
      ),
    };
  }), [result, catalog, openForm, toggleStatus]);

  return (
    <>
      <CrudPageTemplate
        header={{ title: "Quản lý banner", description: "Banner ở trang chủ của khách hàng, số thứ tự nhỏ hiện trước.", icon: <Images className="h-5 w-5" /> }}
        searchInput={
          <div className="flex w-full flex-col items-center gap-4 lg:flex-row">
            <input
              value={title}
              onChange={(e) => { setPage(0); setTitle(e.target.value); }}
              type="search"
              placeholder="Nhập tiêu đề banner..."
              aria-label="Tiêu đề banner"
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
              <Plus className="h-4 w-4" /> Đăng banner
            </button>
          </div>
        }
        columns={[
          { key: "displayOrder", label: "Thứ tự" },
          { key: "title", label: "Banner" },
          { key: "period", label: "Thời gian đăng" },
          { key: "status", label: "Trạng thái" },
          { key: "actions", label: "Hành động" },
        ]}
        rows={rows}
        page={page}
        totalPages={result?.page?.totalPages ?? 0}
        totalElements={result?.page?.totalElements ?? 0}
        loading={loading}
        error={error}
        onPageChange={setPage}
        onRefresh={reload}
      />

      <Modal className="max-w-3xl" open={modalOpen} onClose={() => !saving && setModalOpen(false)} title={editing ? "Sửa banner" : "Đăng banner"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="banner-image" className={LABEL}>Ảnh *</label>
            <input
              id="banner-image"
              type="file"
              accept="image/*"
              aria-describedby="banner-image-hint"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              className={FIELD}
            />
            <p id="banner-image-hint" className="mt-1 text-xs text-slate-500">
              Tỉ lệ 3:1, nên dùng 1536 × 512 px. Ảnh khác tỉ lệ sẽ bị cắt như trong khung xem trước.
            </p>
            {preview && <img src={preview} alt="Xem trước banner" className={`mt-3 w-full rounded-2xl border border-slate-200 object-cover ${BANNER_RATIO}`} />}
          </div>
          <div>
            <label htmlFor="banner-title" className={LABEL}>Tiêu đề *</label>
            <input id="banner-title" required maxLength={150} value={form.title} onChange={(e) => set({ title: e.target.value })} aria-describedby="banner-title-hint" className={FIELD} />
            <p id="banner-title-hint" className="mt-1 text-xs text-slate-500">Dùng để quản lý và mô tả ảnh, không hiện chữ đè lên ảnh.</p>
          </div>
          <div>
            <label htmlFor="banner-link-type" className={LABEL}>Khi bấm vào banner sẽ mở</label>
            <BannerLinkPicker value={form.link} onChange={(link) => set({ link })} catalog={catalog} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="banner-order" className={LABEL}>Thứ tự *</label>
              <input id="banner-order" required type="number" min={0} max={9999} value={form.displayOrder} onChange={(e) => set({ displayOrder: e.target.value })} className={FIELD} />
            </div>
            <div>
              <label htmlFor="banner-start" className={LABEL}>Bắt đầu *</label>
              <input id="banner-start" required type="datetime-local" value={form.startAt} onChange={(e) => set({ startAt: e.target.value })} className={FIELD} />
            </div>
            <div>
              <label htmlFor="banner-end" className={LABEL}>Kết thúc</label>
              <input id="banner-end" type="datetime-local" value={form.endAt} onChange={(e) => set({ endAt: e.target.value })} className={FIELD} />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm">
              {saving && <RefreshCw className="h-4 w-4 animate-spin" />} {editing ? "Lưu" : "Đăng"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal className="max-w-md" open={!!deleting} onClose={() => !saving && setDeleting(null)} title="Xóa banner?">
        <p className="text-sm text-slate-600">
          Banner “{deleting?.title}” sẽ bị xóa hẳn. Nếu chỉ muốn ẩn tạm thời, hãy dùng nút Tắt.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" disabled={saving} onClick={() => setDeleting(null)} className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Hủy</button>
          <button type="button" disabled={saving} onClick={() => void handleDelete()} className="rounded-2xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">Xóa</button>
        </div>
      </Modal>
    </>
  );
}
