import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ClipboardList,
  LogIn,
  LogOut,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  User as UserIcon,
  UserPlus,
} from "lucide-react";
import { UserAvatar } from "./UserAvatar";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useDebounce } from "../hooks/useDebounce";
import * as customerApi from "../lib/customerApi";
import { formatCurrency } from "../lib/format";
import { ProductImage } from "./ProductImage";

const ADMIN_ROLES = ["ROLE_SUPER_ADMIN", "ROLE_STORE_ADMIN"];

/** Debounced product-name suggestions from the search API. */
function useSearchSuggestions(query: string) {
  const debounced = useDebounce(query.trim(), 250);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    if (!debounced) {
      setSuggestions([]);
      return;
    }
    let active = true;
    void customerApi.getSearchSuggestions(debounced).then((names) => {
      if (active) setSuggestions([...new Set(names)]);
    });
    return () => {
      active = false;
    };
  }, [debounced]);

  return suggestions;
}

function AccountMenu() {
  const navigate = useNavigate();
  const { status, session, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const isAuthed = status === "authenticated";
  const isAdmin = session?.user.roles.some((r) => ADMIN_ROLES.includes(r)) ?? false;
  const isCustomer = session?.user.roles.some((r) => r.endsWith("CUSTOMER")) ?? false;
  const item = "flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50";

  const handleSignOut = async () => {
    setOpen(false);
    await signOut();
    navigate("/");
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Tài khoản"
        className="flex items-center gap-2 rounded-lg p-2 transition hover:bg-white/10"
      >
        {isAuthed && session ? (
          <UserAvatar src={session.user.avatarUrl} name={session.user.username} className="h-7 w-7 bg-white text-xs" />
        ) : (
          <UserIcon className="h-6 w-6" />
        )}
        <span className="hidden max-w-[10rem] truncate text-sm font-medium lg:inline">
          {isAuthed ? session?.user.username : "Tài khoản"}
        </span>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-slate-800 shadow-xl"
          onClick={() => setOpen(false)}
        >
          {isAuthed ? (
            <>
              <div className="border-b border-slate-100 px-4 py-2.5 text-xs text-slate-500">
                Xin chào, <span className="font-semibold text-slate-800">{session?.user.username}</span>
              </div>
              <Link role="menuitem" to="/account" className={item}>
                <UserIcon className="h-4 w-4" /> Tài khoản của tôi
              </Link>
              <Link role="menuitem" to="/orders" className={item}>
                <ClipboardList className="h-4 w-4" /> Đơn hàng
              </Link>
              {isCustomer && (
                <Link role="menuitem" to="/reviews" className={item}>
                  <Star className="h-4 w-4" /> Đánh giá của tôi
                </Link>
              )}
              {isAdmin && (
                <Link role="menuitem" to="/admin/dashboard" className={item}>
                  <ShieldCheck className="h-4 w-4" /> Trang quản trị
                </Link>
              )}
              <button role="menuitem" type="button" onClick={handleSignOut} className={`${item} border-t border-slate-100 text-red-600`}>
                <LogOut className="h-4 w-4" /> Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link role="menuitem" to="/login" className={item}>
                <LogIn className="h-4 w-4" /> Đăng nhập
              </Link>
              <Link role="menuitem" to="/register" className={item}>
                <UserPlus className="h-4 w-4" /> Đăng ký
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function CartButton() {
  const navigate = useNavigate();
  const { status } = useAuth();
  const { count, items } = useCart();
  const isAuthed = status === "authenticated";

  const goToCart = () => navigate(isAuthed ? "/cart" : "/login", isAuthed ? undefined : { state: { from: "/cart" } });

  return (
    <div className="group relative">
      <button
        type="button"
        onClick={goToCart}
        aria-label={count > 0 ? `Giỏ hàng, ${count} sản phẩm` : "Giỏ hàng"}
        className="relative rounded-lg p-2 transition hover:bg-white/10"
      >
        <ShoppingCart className="h-6 w-6" />
        {count > 0 && (
          <span className="absolute right-0 top-0 inline-flex min-w-[18px] items-center justify-center rounded-full border-2 border-[var(--color-primary)] bg-[var(--color-accent)] px-1 text-[10px] font-bold leading-4 text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {/* Hover preview (desktop only) */}
      {isAuthed && items.length > 0 && (
        <div className="invisible absolute right-0 top-full z-50 hidden w-96 pt-3 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100 md:block">
          <div className="rounded-xl border border-slate-100 bg-white p-3 text-slate-800 shadow-2xl">
            <h4 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Sản phẩm trong giỏ
            </h4>
            <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
              {items.slice(0, 5).map((it) => (
                <li key={it.cartItemUuid}>
                  <Link to="/cart" className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-slate-50">
                    <ProductImage
                      src={it.variantImageUrl}
                      alt={it.productName ?? ""}
                      className="h-12 w-12 flex-shrink-0 rounded border border-slate-200"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-700">{it.productName}</p>
                      <p className="mt-0.5 text-sm font-semibold text-[var(--color-primary)]">
                        {formatCurrency(it.variantPrice)}
                      </p>
                    </div>
                    <span className="whitespace-nowrap text-sm text-slate-500">x {it.cartItemQuantity ?? 1}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center justify-between border-t border-slate-100 px-1 pt-3">
              <span className="text-sm text-slate-500">
                {items.length > 5 ? `+${items.length - 5} sản phẩm khác` : ""}
              </span>
              <Link to="/cart" className="btn-primary px-5 py-2 text-sm">
                Xem giỏ hàng
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SearchBox() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlKeyword = searchParams.get("keyword") ?? "";
  const [query, setQuery] = useState(urlKeyword);
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const suggestions = useSearchSuggestions(query);
  const listId = useId();

  // Keep the box in sync when the keyword changes elsewhere (chips, back button).
  useEffect(() => setQuery(urlKeyword), [urlKeyword]);
  useEffect(() => setActiveIndex(-1), [suggestions]);

  const open = focused && suggestions.length > 0;

  const submit = (keyword: string) => {
    const trimmed = keyword.trim();
    const params = new URLSearchParams(searchParams);
    if (trimmed) params.set("keyword", trimmed);
    else params.delete("keyword");
    const qs = params.toString();
    navigate(qs ? `/?${qs}` : "/");
    setFocused(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && open) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && open) {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Escape") {
      setFocused(false);
    }
  };

  return (
    <form
      role="search"
      className="relative min-w-0 flex-1"
      onSubmit={(e) => {
        e.preventDefault();
        const picked = open && activeIndex >= 0 ? suggestions[activeIndex] : query;
        setQuery(picked);
        submit(picked);
      }}
    >
      <div className="flex items-center rounded-lg bg-white p-1 shadow-sm transition focus-within:ring-2 focus-within:ring-[var(--color-accent)]">
        <input
          id="search-input"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setFocused(true);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={onKeyDown}
          placeholder="Tìm sản phẩm..."
          aria-label="Tìm sản phẩm"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          className="w-full min-w-0 bg-transparent px-3 py-1.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
        />
        <button
          type="submit"
          aria-label="Tìm kiếm"
          className="flex items-center justify-center rounded-md bg-[var(--color-primary)] px-4 py-1.5 text-white transition hover:bg-[var(--color-primary)]/90"
        >
          <Search className="h-4 w-4" />
        </button>
      </div>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-auto rounded-lg border border-slate-100 bg-white py-1 text-slate-800 shadow-xl"
        >
          {suggestions.map((s, i) => (
            <li
              key={s}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === activeIndex}
              // mousedown fires before the input's blur closes the list
              onMouseDown={(e) => {
                e.preventDefault();
                setQuery(s);
                submit(s);
              }}
              className={`flex cursor-pointer items-center px-4 py-2.5 text-sm transition ${
                i === activeIndex ? "bg-slate-100" : "hover:bg-slate-50"
              }`}
            >
              <Search className="mr-3 h-4 w-4 flex-shrink-0 text-slate-400" />
              <span className="truncate">{s}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

export function CustomerSearchHeader() {
  return (
    <header className="sticky top-0 z-50 bg-[var(--color-primary)] text-white shadow-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6 sm:py-4">
        <Link
          to="/"
          aria-label="Trang chủ e-commerce"
          className="flex flex-shrink-0 items-center gap-2 font-heading text-2xl font-bold tracking-tight transition hover:opacity-90"
        >
          <ShoppingBag className="h-7 w-7" />
          <span className="hidden sm:inline">e-commerce</span>
        </Link>
        <SearchBox />
        <div className="flex flex-shrink-0 items-center gap-1">
          <CartButton />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}

export default CustomerSearchHeader;
