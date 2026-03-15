import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/auth.store';
import AppLayout from './components/layout/AppLayout';

const Login = lazy(() => import('./pages/auth/Login'));
const Signup = lazy(() => import('./pages/auth/Signup'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/auth/VerifyEmail'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ProductList = lazy(() => import('./pages/products/ProductList'));
const ProductForm = lazy(() => import('./pages/products/ProductForm'));
const ProductDetail = lazy(() => import('./pages/products/ProductDetail'));
const CategoryManager = lazy(() => import('./pages/products/CategoryManager'));
const ReceiptList = lazy(() => import('./pages/operations/receipts/ReceiptList'));
const ReceiptForm = lazy(() => import('./pages/operations/receipts/ReceiptForm'));
const ReceiptDetail = lazy(() => import('./pages/operations/receipts/ReceiptDetail'));
const DeliveryList = lazy(() => import('./pages/operations/deliveries/DeliveryList'));
const DeliveryForm = lazy(() => import('./pages/operations/deliveries/DeliveryForm'));
const DeliveryDetail = lazy(() => import('./pages/operations/deliveries/DeliveryDetail'));
const TransferList = lazy(() => import('./pages/operations/transfers/TransferList'));
const TransferForm = lazy(() => import('./pages/operations/transfers/TransferForm'));
const TransferDetail = lazy(() => import('./pages/operations/transfers/TransferDetail'));
const AdjustmentList = lazy(() => import('./pages/operations/adjustments/AdjustmentList'));
const AdjustmentForm = lazy(() => import('./pages/operations/adjustments/AdjustmentForm'));
const MoveHistory = lazy(() => import('./pages/operations/MoveHistory'));
const LowStockAlerts = lazy(() => import('./pages/alerts/LowStockAlerts'));
const WarehouseManager = lazy(() => import('./pages/settings/WarehouseManager'));
const Profile = lazy(() => import('./pages/profile/Profile'));
const AIInsightsDashboard = lazy(() => import('./pages/ai/AIInsightsDashboard'));

function ProtectedRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return !isAuthenticated ? children : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <Suspense fallback={<div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',color:'var(--text-muted)'}}>Loading...</div>}>
      <Routes>
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Signup /></PublicRoute>} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="products" element={<ProductList />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id" element={<ProductDetail />} />
          <Route path="categories" element={<CategoryManager />} />
          <Route path="receipts" element={<ReceiptList />} />
          <Route path="receipts/new" element={<ReceiptForm />} />
          <Route path="receipts/:id" element={<ReceiptDetail />} />
          <Route path="deliveries" element={<DeliveryList />} />
          <Route path="deliveries/new" element={<DeliveryForm />} />
          <Route path="deliveries/:id" element={<DeliveryDetail />} />
          <Route path="transfers" element={<TransferList />} />
          <Route path="transfers/new" element={<TransferForm />} />
          <Route path="transfers/:id" element={<TransferDetail />} />
          <Route path="adjustments" element={<AdjustmentList />} />
          <Route path="adjustments/new" element={<AdjustmentForm />} />
          <Route path="move-history" element={<MoveHistory />} />
          <Route path="alerts" element={<LowStockAlerts />} />
          <Route path="ai-insights" element={<AIInsightsDashboard />} />
          <Route path="settings/warehouses" element={<WarehouseManager />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </Suspense>
  );
}
