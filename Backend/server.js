import express from "express";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Models
import { getAdminModels } from "./models/Admin.js";
import getAttendanceModel from "./models/Attendance.js";
import { getTaskModel } from "./models/Task.js";
import { getDailyTaskUpdateModel } from "./models/DailyTaskUpdate.js";
import { getNotificationModel } from "./models/Notification.js";
import { getCollegeModel } from "./models/College.js";
import { getInstituteModel } from "./models/Institute.js";
import { getFRPModel } from "./models/FRP.js";
import { getPayrollMemberModel } from "./models/PayrollMember.js";
import { getPayslipModel } from "./models/Payslip.js";
import { getLeaveModel } from "./models/Leave.js";
import { getHolidayModel } from "./models/Holiday.js";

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
  "https://admin.aspirenext.in/admin",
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
app.use(express.urlencoded({ extended: true, limit: "20mb" }));
app.use(cookieParser());

setupMiddleware(app);

// ---------------- 2. SINGLE MONGODB CONNECTION POOL WITH .useDb() ----------------

const mongooseOptions = {
  maxPoolSize: 10,
  minPoolSize: 1,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  family: 4, // Force IPv4 to bypass Vercel/Node IPv6 DNS resolution delays (saves 1.0-1.5s)
};

async function connectDB() {
  if (global.dbConnections && global.dbConnected) {
    const { adminCore, aspireTest, dreamCollege, institute } = global.dbConnections;
    if (
      adminCore?.readyState === 1 &&
      aspireTest?.readyState === 1 &&
      dreamCollege?.readyState === 1 &&
      institute?.readyState === 1
    ) {
      return global.dbConnections;
    }
  }

  if (global.dbConnectingPromise) {
    return global.dbConnectingPromise;
  }

function formatMongoUri(uri) {
  if (!uri) return uri;
  return uri.replace(/^(mongodb(?:\+srv)?:\/\/[^:]+:)([^@]+)@(.*)$/, (match, prefix, password, suffix) => {
    const encodedPassword = encodeURIComponent(decodeURIComponent(password));
    return `${prefix}${encodedPassword}@${suffix}`;
  });
}

  global.dbConnectingPromise = (async () => {
    try {
      const mongoUri = formatMongoUri(process.env.MONGO_URI_ADMINCORE);
      // Connect to primary cluster ONCE instead of opening 4 separate SSL socket pools
      const primaryConn = await mongoose
        .createConnection(mongoUri, mongooseOptions)
        .asPromise();

      // Create database handles instantly (0ms) sharing the single connection pool
      const adminCore = primaryConn.useDb("AdminCore", { useCache: true });
      const aspireTest = primaryConn.useDb("AspireTest", { useCache: true });
      const dreamCollege = primaryConn.useDb("DreamCollegeDataBase", { useCache: true });
      const institute = primaryConn.useDb("InstitutesDataBase", { useCache: true });

      adminCore.name = "AdminCore";
      aspireTest.name = "AspireTest";
      dreamCollege.name = "DreamCollegeDataBase";
      institute.name = "InstitutesDataBase";

      global.dbConnections = {
        adminCore,
        aspireTest,
        dreamCollege,
        institute,
      };

      // Register Models
      getAdminModels();
      getAttendanceModel();
      getTaskModel();
      getDailyTaskUpdateModel();
      getNotificationModel();
      getCollegeModel();
      getInstituteModel();
      getFRPModel();
      getPayrollMemberModel();
      getPayslipModel();
      getLeaveModel();
      getHolidayModel();

      global.dbConnected = true;
      console.log("⚡ Single connection pool established for all 4 MongoDB databases");
      return global.dbConnections;
    } catch (err) {
      console.error("Database Connection Error:", err);
      global.dbConnectingPromise = null;
      global.dbConnected = false;
      throw err;
    }
  })();

  return global.dbConnectingPromise;
}

// ---------------- 3. NON-BLOCKING MIDDLEWARE ----------------

app.use(async (req, res, next) => {
  if (req.method === "OPTIONS" || req.path === "/") {
    return next();
  }
  try {
    await connectDB();
    next();
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// ---------------- Routes ----------------

app.use("/api/admin", adminRoutes);
app.use("/admin", adminRoutes);
app.use("/api", routes);
app.use("/api/payroll", payrollRoutes);

app.get("/", (req, res) => {
  res.send("AspireNext AdminCore API is running ✅");
});

import listEndpoints from "express-list-endpoints";

// ---------------- Local Server ----------------

const PORT = process.env.PORT || 5000;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log("📋 Registered Express Routes:");
    console.table(listEndpoints(app));
  });
}

export default app;
