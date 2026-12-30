import { Navigate, Route, Routes } from "react-router-dom";
import Guard from "./components/Guard.jsx";
import Layout from "./components/Layout.jsx";
import { useAuth } from "./context/useAuth.js";
import Dashboard from "./pages/Dashboard.jsx";
import History from "./pages/History.jsx";
import Login from "./pages/Login.jsx";
import Master from "./pages/Master.jsx";
import StoringOrder from "./pages/StoringOrder.jsx";
import SurveyDetail from "./pages/SurveyDetail.jsx";
import SurveyList from "./pages/SurveyList.jsx";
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
        <Route
          path="/"
          element={
            user.role === "surveyor" ? (
              <Navigate to="/survey" replace />
            ) : (
              <Dashboard />
            )
          }
        />
        <Route
          path="/user"
          element={
            <Guard menu="admin">
              <Users />
            </Guard>
          }
        />
        <Route
          path="/master/:type"
          element={
            <Guard>
              <Master />
            </Guard>
          }
        />
        <Route
          path="/storing-order"
          element={
            <Guard menu="storing-order">
              <StoringOrder />
            </Guard>
          }
        />
        <Route
          path="/survey"
          element={
            <Guard menu="survey">
              <SurveyList />
            </Guard>
          }
        />
        <Route
          path="/survey/:id"
          element={
            <Guard menu="survey">
              <SurveyDetail />
            </Guard>
          }
        />
        <Route
          path="/yard"
          element={
            <Guard menu="yard">
              <Yard />
            </Guard>
          }
        />
        <Route
          path="/riwayat"
          element={
            <Guard menu="riwayat">
              <History />
            </Guard>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
