import { Link, Outlet } from "react-router-dom";
import { CustomerSearchHeader } from "../components/CustomerSearchHeader";
import { ChatWidget } from "../components/chat/ChatWidget";

const FOOTER_LINKS = [
  { to: "/", label: "Trang chủ" },
  { to: "/cart", label: "Giỏ hàng" },
  { to: "/orders", label: "Đơn hàng của tôi" },
  { to: "/reviews", label: "Đánh giá của tôi" },
  { to: "/account", label: "Tài khoản" },
];

export function CustomerLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-background)]">
      <CustomerSearchHeader />

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <Link to="/" className="font-heading text-lg font-bold text-[var(--color-primary)]">
              e-commerce
            </Link>
            <p className="mt-1 text-sm text-slate-500">Mua sắm trực tuyến, giao hàng tận nơi.</p>
          </div>
          <nav aria-label="Liên kết chân trang">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {FOOTER_LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="transition hover:text-[var(--color-primary)]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} e-commerce. All rights reserved.
        </div>
      </footer>

      <ChatWidget />
    </div>
  );
}
