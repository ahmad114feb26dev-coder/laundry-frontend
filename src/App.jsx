import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ROLES } from './utils/roles';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import AdaptiveLayout from './layouts/AdaptiveLayout';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';
import GuestRoute from './routes/GuestRoute';

import LandingPage from './pages/auth/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import RateListPage from './pages/public/RateListPage';

import CustomerDashboard from './pages/customer/CustomerDashboard';
import CustomerProfile from './pages/customer/CustomerProfile';
import NewOrderPage from './pages/customer/NewOrderPage';
import CustomerOrdersPage from './pages/customer/CustomerOrdersPage';
import CustomerOrderDetailPage from './pages/customer/CustomerOrderDetailPage';

import RiderDashboard from './pages/rider/RiderDashboard';
import RiderProfile from './pages/rider/RiderProfile';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminServicesPage from './pages/admin/AdminServicesPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminOrderDetailPage from './pages/admin/AdminOrderDetailPage';
import CreateRiderPage from './pages/admin/CreateRiderPage';
import AdminProfile from './pages/admin/AdminProfile';

import UnauthorizedPage from './pages/UnauthorizedPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 4000,
            style: {
              borderRadius: '12px',
              fontSize: '14px',
              maxWidth: '420px',
            },
          }}
        />

        <Routes>
          {/* Public routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
            </Route>
          </Route>

          {/* Public Rate List: uses DashboardLayout (with bottom menu) when logged in, PublicLayout when guest */}
          <Route element={<AdaptiveLayout />}>
            <Route path="/rates" element={<RateListPage />} />
          </Route>

          {/* Protected role-based routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route element={<RoleRoute allowedRoles={[ROLES.CUSTOMER]} />}>
                <Route path="/customer/dashboard" element={<CustomerDashboard />} />
                <Route path="/customer/order/new" element={<NewOrderPage />} />
                <Route path="/customer/orders" element={<CustomerOrdersPage />} />
                <Route path="/customer/orders/:id" element={<CustomerOrderDetailPage />} />
                <Route path="/customer/profile" element={<CustomerProfile />} />
              </Route>

              <Route element={<RoleRoute allowedRoles={[ROLES.RIDER]} />}>
                <Route path="/rider" element={<RiderDashboard />} />
                <Route path="/rider/dashboard" element={<RiderDashboard />} />
                <Route path="/rider/profile" element={<RiderProfile />} />
              </Route>

              <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/orders" element={<AdminOrdersPage />} />
                <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route path="/admin/services" element={<AdminServicesPage />} />
                <Route path="/admin/riders/new" element={<CreateRiderPage />} />
                <Route path="/admin/profile" element={<AdminProfile />} />
              </Route>
            </Route>
          </Route>

          {/* Common routes */}
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
