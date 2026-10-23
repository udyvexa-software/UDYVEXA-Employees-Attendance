import express from "express";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { supabase } from "./config/supabaseClient.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Routes
import { setupMiddleware } from "./config/middleware.js";
import routes from "./routes/index.js";
import adminRoutes from "./routes/adminRoutes.js";
import payrollRoutes from "./routes/payrollRoutes.js";

const app = express();

app.set("trust proxy", 1);

// ---------------- 1. CORS FIRST (Immediate <10ms OPTIONS Preflight Response) ----------------

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://admin.aspirenext.in",
  "https://aspire-admin-dashboard-main-fronten.vercel.app",
  "https://aspire-admin-dashboard-brown.vercel.app",
  "https://aspireteam.aspirenext.in",
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.log("Blocked Origin:", origin);
      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" })) ;
app.use(cookieParser());

setupMiddleware(app);

// ---------------- 2. SUPABASE INITIALIZATION CHECK ----------------

app.use(async (req, res, next) => {
  if (req.method === "OPTIONS" || req.path === "/") {
    return next();
  }
  next();
});

// ---------------- Routes ----------------

app.use("/api/admin", adminRoutes);
app.use("/admin", adminRoutes);
app.use("/api", routes);
app.use("/api/payroll", payrollRoutes);

app.get("/", (req, res) => {
  res.send("AspireNext AdminCore API is running on Supabase PostgreSQL ✅");
});

import listEndpoints from "express-list-endpoints";
import { initTaskScheduler } from "./services/taskScheduler.js";

// ---------------- Local Server & Background Services ----------------

initTaskScheduler();

const PORT = process.env.PORT || 5000;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT} with Supabase PostgreSQL`);
    console.log("📋 Registered Express Routes:");
    console.table(listEndpoints(app));
  });
}

export default app;
