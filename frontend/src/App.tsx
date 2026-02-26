import { Routes, Route, NavLink } from "react-router-dom";
import { BookingPage } from "./pages/BookingPage";
import { InquiryPage } from "./pages/InquiryPage";
import { SubscriptionPage } from "./pages/SubscriptionPage";
import { LoginPage } from "./pages/LoginPage";
import { BookingSuccessPage } from "./pages/BookingSuccessPage";

export default function App() {
  return (
    <>
      <nav>
        <NavLink to="/">予約</NavLink>
        <NavLink to="/inquiry">見積依頼</NavLink>
        <NavLink to="/subscription">サブスク</NavLink>
        <NavLink to="/login">ログイン</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<BookingPage />} />
        <Route path="/booking/success" element={<BookingSuccessPage />} />
        <Route path="/inquiry" element={<InquiryPage />} />
        <Route path="/subscription" element={<SubscriptionPage />} />
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    </>
  );
}
