import { Routes, Route, Navigate } from "react-router-dom";

import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import LiveAuctions from "./pages/LiveAuctions";
import AuctionDetail from "./pages/AuctionDetail";
import CreateAuction from "./pages/CreateAuction";
import MyAuctions from "./pages/MyAuctions";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Insights from "./pages/Insights";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import SellerDashboard from "./pages/SellerDashboard";
import Wallet from "./pages/Wallet";
import Terms from "./pages/Terms";
import AuctionSystem from "./pages/AuctionSystem";

import ProtectedRoute from "./components/ProtectedRoute";
import RoleProtectedRoute from "./components/RoleProtectedRoute";
import GuestRoute from "./components/GuestRoute";
import DashboardLayout from "./components/DashboardLayout";
import { SocketProvider } from "./context/SocketContext";

function App() {
  return (
    <div className="transition-all duration-500 ease-in-out">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/home" element={<Landing />} />
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/auction-system" element={<AuctionSystem />} />

        <Route
          element={
            <ProtectedRoute>
              <SocketProvider>
                <DashboardLayout />
              </SocketProvider>
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route
            path="/seller/dashboard"
            element={
              <RoleProtectedRoute role="seller">
                <SellerDashboard />
              </RoleProtectedRoute>
            }
          />
          <Route path="/live" element={<LiveAuctions />} />
          <Route path="/wallet" element={<Wallet />} />
          <Route path="/auction/:id" element={<AuctionDetail />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/ai" element={<Insights />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<Settings />} />

          <Route
            path="/create"
            element={
              <RoleProtectedRoute allowedRole="seller">
                <CreateAuction />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/my-auctions"
            element={
              <RoleProtectedRoute allowedRole="seller">
                <MyAuctions />
              </RoleProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={
          <div className="ai-page-bg min-h-screen flex items-center justify-center text-slate-100">
            <div className="text-center">
              <h1 className="text-7xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">404</h1>
              <p className="mt-4 text-lg text-slate-400">Page not found</p>
              <a href="/" className="mt-6 inline-block rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-6 py-3 text-sm transition hover:opacity-90">Go Home</a>
            </div>
          </div>
        } />
      </Routes>
    </div>
  );
}

export default App;
