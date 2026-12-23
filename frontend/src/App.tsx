import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppLayout } from './components/layout/AppLayout';
import { LandingPage } from './pages/landing/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { InboxPage } from './pages/inbox/InboxPage';
import { CustomersPage } from './pages/customers/CustomersPage';
import { CustomerDetailPage } from './pages/customers/CustomerDetailPage';
import { OrdersPage } from './pages/orders/OrdersPage';
import { OrderDetailPage } from './pages/orders/OrderDetailPage';
import { InventoryPage } from './pages/inventory/InventoryPage';
import { ProductsPage } from './pages/products/ProductsPage';
import { AutomationsPage } from './pages/automations/AutomationsPage';
import { TelegramPage } from './pages/telegram/TelegramPage';
import { CampaignsPage } from './pages/campaigns/CampaignsPage';
import { FollowupsPage } from './pages/followups/FollowupsPage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { SettingsPage } from './pages/settings/SettingsPage';
import { PublicCheckoutPage } from './pages/public/PublicCheckoutPage';
import { PublicStorePage } from './pages/public/PublicStorePage';
import { CommentsPage } from './pages/comments/CommentsPage';
import { BillingPage } from './pages/billing/BillingPage';
import { SuperAdminPage } from './pages/admin/SuperAdminPage';
import { StoreBuilderPage } from './pages/store/StoreBuilderPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Landing & Marketing */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/landing" element={<LandingPage />} />

          {/* Public Storefront & Shop */}
          <Route path="/store" element={<PublicStorePage />} />
          <Route path="/shop" element={<PublicStorePage />} />

          {/* Public Checkout & Invoice Route */}
          <Route path="/pay/:id" element={<PublicCheckoutPage />} />

          {/* Public Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected App Routes */}
          <Route element={<AppLayout />}>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="inbox" element={<InboxPage />} />
            <Route path="comments" element={<CommentsPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="customers/:id" element={<CustomerDetailPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="orders/:id" element={<OrderDetailPage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="store-settings" element={<StoreBuilderPage />} />
            <Route path="store-builder" element={<StoreBuilderPage />} />
            <Route path="automations" element={<AutomationsPage />} />
            <Route path="telegram" element={<TelegramPage />} />
            <Route path="campaigns" element={<CampaignsPage />} />
            <Route path="followups" element={<FollowupsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="billing" element={<BillingPage />} />
            <Route path="admin" element={<SuperAdminPage />} />
            <Route path="super-admin" element={<SuperAdminPage />} />

            {/* Fallback inside app */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
