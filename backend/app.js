import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { adminOnly, allowMenu } from "./middleware/access.js";
import requireLogin from "./middleware/requireLogin.js";
import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboard.js";
import deliveryOrderRoutes from "./routes/deliveryOrders.js";
import demoRoutes from "./routes/demo.js";
import eorRoutes from "./routes/eors.js";
import masterRoutes from "./routes/masters.js";
import paymentRoutes from "./routes/payments.js";
import releaseOrderRoutes from "./routes/releaseOrders.js";
import reportRoutes from "./routes/reports.js";
import stockRoutes from "./routes/stock.js";
import storingRoutes from "./routes/storing.js";
import surveyRoutes from "./routes/survey.js";
import surveyOutRoutes from "./routes/surveyOut.js";
import userRoutes from "./routes/users.js";
import visitRoutes from "./routes/visits.js";
import yardRoutes from "./routes/yards.js";

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", requireLogin, adminOnly, userRoutes);
app.use("/api/v1/dashboard", requireLogin, allowMenu("dashboard"), dashboardRoutes);
app.use("/api/v1/masters", requireLogin, masterRoutes); // dicek per menu di dalamnya
app.use("/api/v1/storing", requireLogin, allowMenu("storing-order"), storingRoutes);
app.use("/api/v1/survey", requireLogin, allowMenu("survey"), surveyRoutes);
app.use("/api/v1/survey-out", requireLogin, allowMenu("survey-out"), surveyOutRoutes);
app.use("/api/v1/delivery-orders", requireLogin, allowMenu("delivery-order"), deliveryOrderRoutes);
app.use("/api/v1/release-orders", requireLogin, allowMenu("release-order"), releaseOrderRoutes);
app.use("/api/v1/eors", requireLogin, allowMenu("eor"), eorRoutes);
app.use("/api/v1/yards", requireLogin, allowMenu("storing-order", "delivery-order", "yard"), yardRoutes);
// Akses menunya dicek di dalam file route masing-masing
app.use("/api/v1/visits", requireLogin, visitRoutes);
app.use("/api/v1/stock", requireLogin, stockRoutes);
app.use("/api/v1/payments", requireLogin, paymentRoutes);
app.use("/api/v1/reports", requireLogin, reportRoutes);
app.use("/api/v1/demo", requireLogin, demoRoutes);

app.use((err, req, res, _next) => {
  if (err.status) return res.status(err.status).json({ message: err.message });
  if (err.code === "ER_DUP_ENTRY") {
    const slotTaken = err.sqlMessage.includes("uq_yard_slot");
    return res.status(409).json({ message: slotTaken ? "Slot sudah terisi." : "Data dengan kode, nomor, atau nama itu sudah ada." });
  }
  if (err.code === "ER_ROW_IS_REFERENCED_2") {
    return res.status(409).json({ message: "Data ini masih dipakai, jadi tidak bisa dihapus." });
  }
  console.error(err);
  res.status(500).json({ message: "Terjadi kesalahan di server." });
});

export default app;
