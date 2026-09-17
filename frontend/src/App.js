import React from "react";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";

import AuthProvider from "./contexts/AuthContext";
import CurrencyProvider from "./contexts/CurrencyContext";
import CartProvider from "./contexts/CartContext";
import I18nProvider from "./contexts/I18nContext";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import BuyerDashboard from "./pages/BuyerDashboard";
import SupplierDashboard from "./pages/SupplierDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/AdminSidebar";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminPayments from "./pages/admin/AdminPayments";
import AdminDeliveries from "./pages/admin/AdminDeliveries";
import AdminSuppliers from "./pages/admin/AdminSuppliers";
import AdminBuyers from "./pages/admin/AdminBuyers";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminAiSettings from "./pages/admin/AdminAiSettings";
import AdminSettings from "./pages/admin/AdminSettings";

function App() {
    return (
        <I18nProvider>
            <CurrencyProvider>
                <AuthProvider>
                    <CartProvider>
                        <div className="App">
                            <BrowserRouter>
                                <Routes>
                                    <Route path="/" element={<Home />} />
                                    <Route path="/login" element={<Login />} />
                                    <Route path="/register" element={<Register />} />
                                    <Route path="/forgot-password" element={<ForgotPassword />} />
                                    <Route path="/reset-password" element={<ResetPassword />} />
                                    <Route path="/products" element={<Products />} />
                                    <Route path="/products/:id" element={<ProductDetail />} />
                                    <Route path="/cart" element={<Cart />} />
                                    <Route
                                        path="/checkout"
                                        element={
                                            <ProtectedRoute roles={["buyer"]}>
                                                <Checkout />
                                            </ProtectedRoute>
                                        }
                                    />
                                    <Route
                                        path="/buyer"
                                        element={
                                            <ProtectedRoute roles={["buyer"]}>
                                                <BuyerDashboard />
                                            </ProtectedRoute>
                                        }
                                    />
                                    <Route
                                        path="/supplier"
                                        element={
                                            <ProtectedRoute roles={["supplier"]}>
                                                <SupplierDashboard />
                                            </ProtectedRoute>
                                        }
                                    />
                                    <Route
                                        path="/admin"
                                        element={
                                            <ProtectedRoute roles={["admin"]}>
                                                <AdminLayout />
                                            </ProtectedRoute>
                                        }
                                    >
                                        <Route index element={<AdminDashboard />} />
                                        <Route path="suppliers" element={<AdminSuppliers />} />
                                        <Route path="buyers" element={<AdminBuyers />} />
                                        <Route path="products" element={<AdminProducts />} />
                                        <Route path="orders" element={<AdminOrders />} />
                                        <Route path="deliveries" element={<AdminDeliveries />} />
                                        <Route path="payments" element={<AdminPayments />} />
                                        <Route path="analytics" element={<AdminAnalytics />} />
                                        <Route path="ai-settings" element={<AdminAiSettings />} />
                                        <Route path="settings" element={<AdminSettings />} />
                                    </Route>
                                </Routes>
                                <Toaster richColors position="top-right" />
                            </BrowserRouter>
                        </div>
                    </CartProvider>
                </AuthProvider>
            </CurrencyProvider>
        </I18nProvider>
    );
}

export default App;
