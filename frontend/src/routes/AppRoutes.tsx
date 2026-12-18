import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { MainLayout } from "../layouts/MainLayout";

const Addresses = lazy(() =>
  import("../pages/Addresses").then((m) => ({ default: m.Addresses })),
);
import { About } from "../pages/About";
const AdminCategories = lazy(() =>
  import("../pages/AdminCategories").then((m) => ({
    default: m.AdminCategories,
  })),
);
const AdminDashboard = lazy(() =>
  import("../pages/AdminDashboard").then((m) => ({
    default: m.AdminDashboard,
  })),
);
const AdminFinance = lazy(() =>
  import("../pages/AdminFinance").then((m) => ({ default: m.AdminFinance })),
);
const AdminLowStock = lazy(() =>
  import("../pages/AdminLowStock").then((m) => ({ default: m.AdminLowStock })),
);
const AdminOrderDetails = lazy(() =>
  import("../pages/AdminOrderDetails").then((m) => ({
    default: m.AdminOrderDetails,
  })),
);
const AdminOrders = lazy(() =>
  import("../pages/AdminOrders").then((m) => ({ default: m.AdminOrders })),
);
const AdminProducts = lazy(() =>
  import("../pages/AdminProducts").then((m) => ({ default: m.AdminProducts })),
);
const AdminProfitReport = lazy(() =>
  import("../pages/AdminProfitReport").then((m) => ({
    default: m.AdminProfitReport,
  })),
);
const AdminReports = lazy(() =>
  import("../pages/AdminReports").then((m) => ({ default: m.AdminReports })),
);
const AdminPricingSimulator = lazy(() =>
  import("../pages/AdminPricingSimulator").then((m) => ({
    default: m.AdminPricingSimulator,
  })),
);
const AdminPhysicalOrders = lazy(() =>
  import("../pages/AdminPhysicalOrders").then((m) => ({
    default: m.AdminPhysicalOrders,
  })),
);
const AdminStoreContent = lazy(() =>
  import("../pages/AdminStoreContent").then((m) => ({
    default: m.AdminStoreContent,
  })),
);
const Pos = lazy(() =>
  import("../pages/Pos").then((m) => ({ default: m.Pos })),
);
const PosSales = lazy(() =>
  import("../pages/PosSales").then((m) => ({ default: m.PosSales })),
);
const PosSaleDetails = lazy(() =>
  import("../pages/PosSaleDetails").then((m) => ({
    default: m.PosSaleDetails,
  })),
);
const Cart = lazy(() =>
  import("../pages/Cart").then((m) => ({ default: m.Cart })),
);
import { Contact } from "../pages/Contact";
import { Forbidden } from "../pages/Forbidden";
const ForgotPassword = lazy(() =>
  import("../pages/ForgotPassword").then((m) => ({
    default: m.ForgotPassword,
  })),
);
import { Home } from "../pages/Home";
const Login = lazy(() =>
  import("../pages/Login").then((m) => ({ default: m.Login })),
);
import { NotFound } from "../pages/NotFound";
const OrderDetails = lazy(() =>
  import("../pages/OrderDetails").then((m) => ({ default: m.OrderDetails })),
);
const Orders = lazy(() =>
  import("../pages/Orders").then((m) => ({ default: m.Orders })),
);
const Payment = lazy(() =>
  import("../pages/Payment").then((m) => ({ default: m.Payment })),
);
const ProductDetails = lazy(() =>
  import("../pages/ProductDetails").then((m) => ({
    default: m.ProductDetails,
  })),
);
import { Products } from "../pages/Products";
const Profile = lazy(() =>
  import("../pages/Profile").then((m) => ({ default: m.Profile })),
);
const Register = lazy(() =>
  import("../pages/Register").then((m) => ({ default: m.Register })),
);
const ResetPassword = lazy(() =>
  import("../pages/ResetPassword").then((m) => ({ default: m.ResetPassword })),
);
const Wishlist = lazy(() =>
  import("../pages/Wishlist").then((m) => ({ default: m.Wishlist })),
);

const AdminRoute = lazy(() =>
  import("./AdminRoute").then((m) => ({ default: m.AdminRoute })),
);
import { CashierRoute } from "./CashierRoute";
import { ProtectedRoute } from "./ProtectedRoute";
import { useAuth } from "../hooks/useAuth";

function HomeEntry() {
  const { user } = useAuth();

  if (user?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  if (user?.role === "cashier") {
    return <Navigate to="/admin/pos" replace />;
  }

  return <Home />;
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p role="status">Carregando página…</p>}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomeEntry />} />
            <Route path="/menu" element={<OrderDetails publicReturn />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:id" element={<ProductDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/forbidden" element={<Forbidden />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/cart" element={<Cart />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/orders/:id" element={<OrderDetails />} />
              <Route path="/payment/:orderId" element={<Payment />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/addresses" element={<Addresses />} />
              <Route path="/wishlist" element={<Wishlist />} />
            </Route>

            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/products" element={<AdminProducts />} />
              <Route path="/admin/low-stock" element={<AdminLowStock />} />
              <Route path="/admin/categories" element={<AdminCategories />} />
              <Route path="/admin/content" element={<AdminStoreContent />} />
              <Route path="/admin/reports" element={<AdminReports />} />
              <Route
                path="/admin/reports/profit"
                element={<AdminProfitReport />}
              />
              <Route path="/admin/finance" element={<AdminFinance />} />
              <Route
                path="/admin/pricing"
                element={<AdminPricingSimulator />}
              />
              <Route path="/admin/orders" element={<AdminOrders />} />
              <Route path="/admin/orders/:id" element={<AdminOrderDetails />} />
            </Route>

            <Route element={<CashierRoute />}>
              <Route path="/admin/pos" element={<Pos />} />
              <Route
                path="/admin/physical-orders"
                element={<AdminPhysicalOrders />}
              />
              <Route path="/admin/pos/sales" element={<PosSales />} />
              <Route path="/admin/pos/sales/:id" element={<PosSaleDetails />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
