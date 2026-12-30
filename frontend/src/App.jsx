import { Navigate, Route, Routes } from "react-router-dom";
import Guard from "./components/Guard.jsx";
import Layout from "./components/Layout.jsx";
import { useAuth } from "./context/useAuth.js";
import BlockContainer from "./pages/BlockContainer.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import DeliveryOrders from "./pages/DeliveryOrders.jsx";
import Eors from "./pages/Eors.jsx";
import Guide from "./pages/Guide.jsx";
import History from "./pages/History.jsx";
import Login from "./pages/Login.jsx";
import Master from "./pages/Master.jsx";
import Payments from "./pages/Payments.jsx";
import Receipt from "./pages/Receipt.jsx";
import ReleaseOrders from "./pages/ReleaseOrders.jsx";
import Report from "./pages/Report.jsx";
import StoringOrder from "./pages/StoringOrder.jsx";
import SurveyDetail from "./pages/SurveyDetail.jsx";
import SurveyList from "./pages/SurveyList.jsx";
import SurveyOutDetail from "./pages/SurveyOutDetail.jsx";
import SurveyOutList from "./pages/SurveyOutList.jsx";
import UpdateInOut from "./pages/UpdateInOut.jsx";
import Users from "./pages/Users.jsx";
import Yard from "./pages/Yard.jsx";

export default function App() {
  const { user } = useAuth();

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={user.role === "surveyor" ? <Navigate to="/survey" replace /> : <Dashboard />} />
        <Route path="/user" element={<Guard menu="admin"><Users /></Guard>} />
        <Route path="/master/:type" element={<Guard><Master /></Guard>} />
        <Route path="/storing-order" element={<Guard menu="storing-order"><StoringOrder /></Guard>} />
        <Route path="/survey" element={<Guard menu="survey"><SurveyList /></Guard>} />
        <Route path="/survey/:id" element={<Guard menu="survey"><SurveyDetail /></Guard>} />
        <Route path="/delivery-order" element={<Guard menu="delivery-order"><DeliveryOrders /></Guard>} />
        <Route path="/release-order" element={<Guard menu="release-order"><ReleaseOrders /></Guard>} />
        <Route path="/survey-out" element={<Guard menu="survey-out"><SurveyOutList /></Guard>} />
        <Route path="/survey-out/:id" element={<Guard menu="survey-out"><SurveyOutDetail /></Guard>} />
        <Route path="/eor" element={<Guard menu="eor"><Eors /></Guard>} />
        <Route path="/update-inout" element={<Guard menu="update-inout"><UpdateInOut /></Guard>} />
        <Route path="/block" element={<Guard menu="block"><BlockContainer /></Guard>} />
        <Route path="/payment-in" element={<Guard menu="payment-in"><Payments direction="IN" /></Guard>} />
        <Route path="/payment-out" element={<Guard menu="payment-out"><Payments direction="OUT" /></Guard>} />
        <Route path="/nota/:id" element={<Receipt />} />
        <Route path="/report/:type" element={<Guard prefix="report-"><Report /></Guard>} />
        <Route path="/panduan" element={<Guide />} />
        <Route path="/yard" element={<Guard menu="yard"><Yard /></Guard>} />
        <Route path="/riwayat" element={<Guard menu="riwayat"><History /></Guard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
