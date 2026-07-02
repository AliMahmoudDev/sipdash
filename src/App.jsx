import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "./lib/themeContext";
import Home from "./pages/Home";
import StoreDetail from "./pages/StoreDetail";
import Cart from "./pages/Cart";
import OrderTracking from "./pages/OrderTracking";
import Orders from "./pages/Orders";
import Account from "./pages/Account";
import Rewards from "./pages/Rewards";
import Notifications from "./pages/Notifications";
import NotificationSettings from "./pages/NotificationSettings";
import SipBot from "./pages/SipBot";
import PartyPlanner from "./pages/PartyPlanner";
import SipPass from "./pages/SipPass";
import Referral from "./pages/Referral";
import AdminDashboard from "./pages/AdminDashboard";
import ToastContainer from "./components/Toast";
import PushPrompt from "./components/PushPrompt";
import { registerServiceWorker } from "./lib/pushNotifications";

export default function App() {
  useEffect(() => { registerServiceWorker(); }, []);
  return (
    <ThemeProvider>
      <Router>
        <ToastContainer />
        <PushPrompt />
        <Routes>
          <Route path="/"                        element={<Home />} />
          <Route path="/store/:storeId"          element={<StoreDetail />} />
          <Route path="/cart"                    element={<Cart />} />
          <Route path="/order/:orderId"          element={<OrderTracking />} />
          <Route path="/orders"                  element={<Orders />} />
          <Route path="/account"                 element={<Account />} />
          <Route path="/rewards"                 element={<Rewards />} />
          <Route path="/notifications"           element={<Notifications />} />
          <Route path="/notification-settings"   element={<NotificationSettings />} />
          <Route path="/sipbot"                  element={<SipBot />} />
          <Route path="/drink-finder"            element={<SipBot />} />
          <Route path="/party-planner"           element={<PartyPlanner />} />
          <Route path="/sippass"                 element={<SipPass />} />
          <Route path="/referral"                element={<Referral />} />
          <Route path="/admin"                   element={<AdminDashboard />} />
          <Route path="*"                        element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}
