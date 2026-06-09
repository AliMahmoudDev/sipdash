import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import StoreDetail from "./pages/StoreDetail";
import Cart from "./pages/Cart";
import OrderTracking from "./pages/OrderTracking";
import Orders from "./pages/Orders";
import Account from "./pages/Account";
import Rewards from "./pages/Rewards";
import Notifications from "./pages/Notifications";
import ToastContainer from "./components/Toast";

export default function App() {
  return (
    <Router>
      {/* Global toast overlay */}
      <ToastContainer />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/store/:storeId" element={<StoreDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/order/:orderId" element={<OrderTracking />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/account" element={<Account />} />
        <Route path="/rewards" element={<Rewards />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
