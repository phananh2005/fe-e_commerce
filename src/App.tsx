import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { createBrowserRouter, createRoutesFromElements, Navigate, Route } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { RoleRoute } from "./components/RoleRoute";
import { LoadingScreen } from "./components/LoadingScreen";
import { CustomerLayout } from "./layouts/CustomerLayout";
import HomePage from "./pages/customer/HomePage";

/** Lazy-load a named export so each page ships in its own chunk. */
function lazyNamed<K extends string>(
  load: () => Promise<Record<K, ComponentType>>,
  name: K,
) {
  return lazy(() => load().then((m) => ({ default: m[name] })));
}

const page = (node: ReactNode) => <Suspense fallback={<LoadingScreen />}>{node}</Suspense>;

// Customer
const ProductPage = lazy(() => import("./pages/customer/ProductPage"));
const CartPage = lazy(() => import("./pages/customer/CartPage"));
const CheckoutPage = lazy(() => import("./pages/customer/CheckoutPage"));
const OrderSuccessPage = lazy(() => import("./pages/customer/OrderSuccessPage"));
const CustomerOrdersPage = lazyNamed(() => import("./pages/customer/OrdersPage"), "OrdersPage");
const OrderDetailPage = lazyNamed(() => import("./pages/customer/OrderDetailPage"), "OrderDetailPage");
const MyReviewsPage = lazyNamed(() => import("./pages/customer/MyReviewsPage"), "MyReviewsPage");

// Shared
const AccountPage = lazy(() => import("./pages/shared/AccountPage"));
const NotFoundPage = lazy(() => import("./pages/shared/NotFoundPage"));
const LoginPage = lazyNamed(() => import("./pages/shared/LoginPage"), "LoginPage");
const RegisterPage = lazyNamed(() => import("./pages/shared/RegisterPage"), "RegisterPage");

// Admin (only downloaded by admins)
const AdminLayout = lazyNamed(() => import("./layouts/AdminLayout"), "AdminLayout");
const DashboardPage = lazyNamed(() => import("./pages/admin/DashboardPage"), "DashboardPage");
const UsersPage = lazyNamed(() => import("./pages/admin/UsersPage"), "UsersPage");
const BrandPage = lazyNamed(() => import("./pages/admin/BrandPage"), "BrandPage");
const CategoryPage = lazyNamed(() => import("./pages/admin/CategoryPage"), "CategoryPage");
const ProductsPage = lazyNamed(() => import("./pages/admin/ProductsPage"), "ProductsPage");
const ProductFormPage = lazyNamed(() => import("./pages/admin/ProductFormPage"), "ProductFormPage");
const VoucherPage = lazyNamed(() => import("./pages/admin/VoucherPage"), "VoucherPage");
const ChatPage = lazyNamed(() => import("./pages/admin/ChatPage"), "ChatPage");
const BannerPage = lazyNamed(() => import("./pages/admin/BannerPage"), "BannerPage");
const AdminOrdersPage = lazyNamed(() => import("./pages/admin/OrdersPage"), "OrdersPage");

export const router = createBrowserRouter(
  createRoutesFromElements(
    <Route>
      {/* Public shop routes */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/products/:id" element={page(<ProductPage />)} />
      </Route>

      <Route path="/login" element={page(<LoginPage />)} />
      <Route path="/register" element={page(<RegisterPage />)} />

      {/* Protected customer routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<CustomerLayout />}>
          <Route path="/cart" element={page(<CartPage />)} />
          <Route path="/checkout" element={page(<CheckoutPage />)} />
          <Route path="/order-success" element={page(<OrderSuccessPage />)} />
          <Route path="/account" element={page(<AccountPage />)} />
          <Route path="/orders" element={page(<CustomerOrdersPage />)} />
          <Route path="/orders/:id" element={page(<OrderDetailPage />)} />
          <Route path="/reviews" element={page(<MyReviewsPage />)} />
        </Route>
      </Route>

      {/* Protected admin routes */}
      <Route element={<RoleRoute allowedRoles={["ROLE_SUPER_ADMIN", "ROLE_STORE_ADMIN"]} />}>
        <Route path="/admin" element={page(<AdminLayout />)}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={page(<DashboardPage />)} />
          <Route path="categories" element={page(<CategoryPage />)} />
          <Route path="brands" element={page(<BrandPage />)} />
          <Route path="users" element={page(<UsersPage />)} />
          <Route path="products" element={page(<ProductsPage />)} />
          <Route path="products/new" element={page(<ProductFormPage />)} />
          <Route path="products/:id/edit" element={page(<ProductFormPage />)} />
          <Route path="orders" element={page(<AdminOrdersPage />)} />
          <Route path="vouchers" element={page(<VoucherPage />)} />
          <Route path="banners" element={page(<BannerPage />)} />
          <Route path="chat" element={page(<ChatPage />)} />
          <Route path="account" element={page(<AccountPage />)} />
        </Route>
      </Route>

      <Route path="*" element={page(<NotFoundPage />)} />
    </Route>,
  ),
);
