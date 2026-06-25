import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/layout';

// Login
import { SuperAdminLogin, AdminLogin, VendorLogin } from './pages/shared/Login';

// Admin
import AdminDashboard from './pages/admin/Dashboard';
import { CategoriesPage, SubCategoriesPage } from './pages/admin/Categories';
import ProductsPage from './pages/admin/Products';
import { OrdersPage, BookingsPage, ServicesPage, VendorsPage, UsersPage, DeliveryBoysPage, ServicePersonsPage } from './pages/admin/PeoplePages';
import { OffersPage, PromoCodesPage, VendorPlansPage, PincodesPage, TranslationsPage, SettingsPage, AuditLogsPage, AdminUsersPage } from './pages/admin/SystemPages';
import SpOnboardingDashboard from './pages/onboarding/OnboardingDashboard';
import VendorOnboardingDashboard from './pages/onboarding/VendorOnboardingDashboard';
// Vendor
import { VendorDashboard, VendorOrders, VendorProducts, VendorOffers, VendorDeliveryBoys, VendorTeam, VendorPayouts, VendorSubscription, VendorProfile, VendorBank } from './pages/vendor/VendorPages';

// Onboarding
import { VendorOnboarding, SpOnboarding, DocumentReviewPanel } from './pages/onboarding/OnboardingPages';

// CRM
import { CrmDashboard, CrmTicketsPage, StaffManagementPage, DailyTargetsPage, TelecallerDashboard } from './pages/crm/CrmPages';

// ── ONBOARDING WRAPPER PAGES (need vendorId / spId from URL) ─────────────
function VendorOnboardingPage() {
  const id = new URLSearchParams(window.location.search).get('id') || window.location.pathname.split('/').pop();
  return <VendorOnboarding vendorId={parseInt(id) || 0} />;
}
function SpOnboardingPage() {
  const id = new URLSearchParams(window.location.search).get('id') || window.location.pathname.split('/').pop();
  return <SpOnboarding spId={parseInt(id) || 0} />;
}

// ── PROTECTED ROUTE ───────────────────────────────────────────────────────
function ProtectedRoute({ children, allowedRoles }) {
  const { isAuth, role, loading } = useAuth();
  if (loading) return null;
  if (!isAuth) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(role))
    return <Navigate to={role === 'vendor' ? '/vendor/dashboard' : '/admin/dashboard'} replace />;
  return <AppShell>{children}</AppShell>;
}

function RootRedirect() {
  const { isAuth, role, loading } = useAuth();
  if (loading) return null;
  if (!isAuth) return <Navigate to="/login" replace />;
  if (role === 'vendor') return <Navigate to="/vendor/dashboard" replace />;
  return <Navigate to="/admin/dashboard" replace />;
}

// ── ALL ROUTES ────────────────────────────────────────────────────────────
function AppRoutes() {
  const ALL_ADMIN = ['admin', 'superadmin'];
  const ALL_STAFF = ['admin', 'superadmin', 'marketing', 'telecaller', 'field_agent'];

  return (
    <Routes>
      {/* ── PUBLIC ── */}
      <Route path="/login"            element={<AdminLogin />} />
      <Route path="/superadmin/login" element={<SuperAdminLogin />} />
      <Route path="/vendor/login"     element={<VendorLogin />} />
      <Route path="/"                 element={<RootRedirect />} />

      {/* ── ADMIN ── */}
      <Route path="/admin/dashboard"           element={<ProtectedRoute allowedRoles={ALL_ADMIN}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/orders"              element={<ProtectedRoute allowedRoles={ALL_ADMIN}><OrdersPage /></ProtectedRoute>} />
      <Route path="/admin/bookings"            element={<ProtectedRoute allowedRoles={ALL_ADMIN}><BookingsPage /></ProtectedRoute>} />
      <Route path="/admin/categories"          element={<ProtectedRoute allowedRoles={ALL_ADMIN}><CategoriesPage /></ProtectedRoute>} />
      <Route path="/admin/sub-categories"      element={<ProtectedRoute allowedRoles={ALL_ADMIN}><SubCategoriesPage /></ProtectedRoute>} />
      <Route path="/admin/products"            element={<ProtectedRoute allowedRoles={ALL_ADMIN}><ProductsPage /></ProtectedRoute>} />
      <Route path="/admin/services"            element={<ProtectedRoute allowedRoles={ALL_ADMIN}><ServicesPage /></ProtectedRoute>} />
      <Route path="/admin/service-packs"       element={<ProtectedRoute allowedRoles={ALL_ADMIN}><ServicesPage /></ProtectedRoute>} />
      <Route path="/admin/vendors"             element={<ProtectedRoute allowedRoles={ALL_ADMIN}><VendorsPage /></ProtectedRoute>} />
      <Route path="/admin/users"               element={<ProtectedRoute allowedRoles={ALL_ADMIN}><UsersPage /></ProtectedRoute>} />
      <Route path="/admin/delivery-boys"       element={<ProtectedRoute allowedRoles={ALL_ADMIN}><DeliveryBoysPage /></ProtectedRoute>} />
      <Route path="/admin/service-persons"     element={<ProtectedRoute allowedRoles={ALL_ADMIN}><ServicePersonsPage /></ProtectedRoute>} />
      <Route path="/admin/offers"              element={<ProtectedRoute allowedRoles={ALL_ADMIN}><OffersPage /></ProtectedRoute>} />
      <Route path="/admin/promo-codes"         element={<ProtectedRoute allowedRoles={ALL_ADMIN}><PromoCodesPage /></ProtectedRoute>} />
      <Route path="/admin/vendor-plans"        element={<ProtectedRoute allowedRoles={ALL_ADMIN}><VendorPlansPage /></ProtectedRoute>} />
      <Route path="/admin/pincodes"            element={<ProtectedRoute allowedRoles={ALL_ADMIN}><PincodesPage /></ProtectedRoute>} />
      <Route path="/admin/translations"        element={<ProtectedRoute allowedRoles={ALL_ADMIN}><TranslationsPage /></ProtectedRoute>} />
      <Route path="/admin/audit-logs"          element={<ProtectedRoute allowedRoles={ALL_ADMIN}><AuditLogsPage /></ProtectedRoute>} />
      <Route path="/admin/admin-users"         element={<ProtectedRoute allowedRoles={['superadmin']}><AdminUsersPage /></ProtectedRoute>} />
      <Route path="/admin/settings"            element={<ProtectedRoute allowedRoles={ALL_ADMIN}><SettingsPage /></ProtectedRoute>} />

      {/* ── ONBOARDING ── */}
      <Route path="/admin/onboarding/vendor"        element={<ProtectedRoute allowedRoles={[...ALL_ADMIN,...ALL_STAFF]}><VendorOnboardingPage /></ProtectedRoute>} />
      <Route path="/admin/onboarding/vendor/:id"    element={<ProtectedRoute allowedRoles={[...ALL_ADMIN,...ALL_STAFF]}><VendorOnboardingPage /></ProtectedRoute>} />
     <Route
  path="/admin/onboarding/sp"
  element={
    <ProtectedRoute allowedRoles={[...ALL_ADMIN,...ALL_STAFF]}>
      <SpOnboardingDashboard />
    </ProtectedRoute>
  }
/>
<Route
  path="/admin/onboarding/vendors"
  element={
    <ProtectedRoute allowedRoles={[...ALL_ADMIN, ...ALL_STAFF]}>
      <VendorOnboardingDashboard />
    </ProtectedRoute>
  }
/>
      <Route path="/admin/onboarding/sp/:id"        element={<ProtectedRoute allowedRoles={[...ALL_ADMIN,...ALL_STAFF]}><SpOnboardingPage /></ProtectedRoute>} />
      <Route path="/admin/onboarding/docs/vendors"  element={<ProtectedRoute allowedRoles={ALL_ADMIN}><DocumentReviewPanel type="vendor" /></ProtectedRoute>} />
      <Route path="/admin/onboarding/docs/sp"       element={<ProtectedRoute allowedRoles={ALL_ADMIN}><DocumentReviewPanel type="sp" /></ProtectedRoute>} />

      {/* ── CRM ── */}
      <Route path="/admin/crm"         element={<ProtectedRoute allowedRoles={[...ALL_ADMIN,...ALL_STAFF]}><CrmDashboard /></ProtectedRoute>} />
      <Route path="/admin/crm/tickets" element={<ProtectedRoute allowedRoles={[...ALL_ADMIN,...ALL_STAFF]}><CrmTicketsPage /></ProtectedRoute>} />
      <Route path="/admin/crm/staff"   element={<ProtectedRoute allowedRoles={ALL_ADMIN}><StaffManagementPage /></ProtectedRoute>} />
      <Route path="/admin/crm/targets" element={<ProtectedRoute allowedRoles={ALL_ADMIN}><DailyTargetsPage /></ProtectedRoute>} />
      <Route path="/admin/crm/my"      element={<ProtectedRoute allowedRoles={[...ALL_ADMIN,...ALL_STAFF]}><TelecallerDashboard /></ProtectedRoute>} />

      {/* ── VENDOR ── */}
      <Route path="/vendor/dashboard"     element={<ProtectedRoute allowedRoles={['vendor']}><VendorDashboard /></ProtectedRoute>} />
      <Route path="/vendor/orders"        element={<ProtectedRoute allowedRoles={['vendor']}><VendorOrders /></ProtectedRoute>} />
      <Route path="/vendor/products"      element={<ProtectedRoute allowedRoles={['vendor']}><VendorProducts /></ProtectedRoute>} />
      <Route path="/vendor/offers"        element={<ProtectedRoute allowedRoles={['vendor']}><VendorOffers /></ProtectedRoute>} />
      <Route path="/vendor/delivery-boys" element={<ProtectedRoute allowedRoles={['vendor']}><VendorDeliveryBoys /></ProtectedRoute>} />
      <Route path="/vendor/team"          element={<ProtectedRoute allowedRoles={['vendor']}><VendorTeam /></ProtectedRoute>} />
      <Route path="/vendor/payouts"       element={<ProtectedRoute allowedRoles={['vendor']}><VendorPayouts /></ProtectedRoute>} />
      <Route path="/vendor/subscription"  element={<ProtectedRoute allowedRoles={['vendor']}><VendorSubscription /></ProtectedRoute>} />
      <Route path="/vendor/profile"       element={<ProtectedRoute allowedRoles={['vendor']}><VendorProfile /></ProtectedRoute>} />
      <Route path="/vendor/bank"          element={<ProtectedRoute allowedRoles={['vendor']}><VendorBank /></ProtectedRoute>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
