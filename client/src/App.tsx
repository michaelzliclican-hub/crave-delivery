import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { SocketProvider } from './context/SocketContext';
import { Navbar } from './components/Navbar';
import { CartDrawer } from './components/CartDrawer';
import { HomePage } from './pages/HomePage';
import { RestaurantPage } from './pages/RestaurantPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { OrdersHistoryPage } from './pages/OrdersHistoryPage';
import { AuthPage } from './pages/AuthPage';
import { PartnerDashboardPage } from './pages/PartnerDashboardPage';
import { RiderPortalPage } from './pages/RiderPortalPage';
import type { UserRole } from './types';

function RoleRoute({
  allowed,
  children,
}: {
  allowed: UserRole[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="p-12 text-center text-sm text-gray-500">Loading...</div>;
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  if (!allowed.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <CartProvider>
            <div className="min-h-screen flex flex-col bg-[#F8F8F8] text-[#1C1C1C]">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/restaurant/:id" element={<RestaurantPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route
                    path="/orders"
                    element={
                      <RoleRoute allowed={['customer']}>
                        <OrdersHistoryPage />
                      </RoleRoute>
                    }
                  />
                  <Route
                    path="/orders/:id"
                    element={
                      <RoleRoute allowed={['customer', 'restaurant', 'rider']}>
                        <OrderTrackingPage />
                      </RoleRoute>
                    }
                  />
                  <Route
                    path="/partner"
                    element={
                      <RoleRoute allowed={['restaurant']}>
                        <PartnerDashboardPage />
                      </RoleRoute>
                    }
                  />
                  <Route
                    path="/rider"
                    element={
                      <RoleRoute allowed={['rider']}>
                        <RiderPortalPage />
                      </RoleRoute>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
              <CartDrawer />
            </div>
          </CartProvider>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
