import express from "express";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { supabase, supabaseKeyRole } from "./config/supabaseClient.js";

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

const isVercel = Boolean(process.env.VERCEL);
const isProduction = process.env.NODE_ENV === "production" || isVercel;

/**
 * Builds the explicit CORS allowlist from environment configuration,
 * Vercel deployment URLs, and localhost origins in non-production.
 */
const buildAllowedOrigins = () => {
  const origins = new Set();

  if (!isProduction) {
    origins.add("http://localhost:5173");
    origins.add("http://localhost:5174");
  }

  const extraOrigins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean);
  for (const origin of extraOrigins) {
    origins.add(origin);
  }

  for (const hostVar of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    const cleanHost = (hostVar || "").trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (cleanHost) {
      origins.add(`https://${cleanHost}`);
    }
  }

  return origins;
};

const allowedOrigins = buildAllowedOrigins();

const corsAllowedConfig = {
  origin: true,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(
  cors((req, callback) => {
    const origin = req.header("Origin");
    if (!origin) {
      return callback(null, corsAllowedConfig);
    }

    const normalizedOrigin = origin.replace(/\/$/, "");
    if (allowedOrigins.has(normalizedOrigin)) {
      return callback(null, corsAllowedConfig);
    }

    // Allow same-origin requests on Vercel Services deployments
    if (isVercel && req.headers["x-vercel-id"]) {
      const forwardedHost = String(
        req.headers["x-forwarded-host"] || req.headers.host || ""
      )
        .split(",")[0]
        .trim();
      try {
        const originUrl = new URL(normalizedOrigin);
        if (forwardedHost && originUrl.host === forwardedHost && originUrl.protocol === "https:") {
          return callback(null, corsAllowedConfig);
        }
      } catch {
        // Malformed Origin header falls through to rejection
      }
    }

    console.warn("Blocked CORS Origin:", origin);
    return callback(new Error("Not allowed by CORS"));
  })
);

app.use(cookieParser());

setupMiddleware(app);

// ---------------- 2. SUPABASE INITIALIZATION CHECK ----------------

app.use(async (req, res, next) => {
  if (req.method === "OPTIONS" || req.path === "/" || req.path === "/api/health") {
    return next();
  }
  next();
});

// ---------------- Routes ----------------

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "backend",
    environment: isVercel ? "vercel" : process.env.NODE_ENV || "development",
    supabaseKeyRole,
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/admin", adminRoutes);
app.use("/api", routes);
app.use("/api/payroll", payrollRoutes);

app.get("/", (req, res) => {
  res.send("UDYVEXA Workforce & Attendance API is running on Supabase PostgreSQL ✅");
});

app.use((err, req, res, next) => {
  if (err && err.message === "Not allowed by CORS") {
    return res.status(403).json({ message: "Not allowed by CORS" });
  }
  return next(err);
});

import listEndpoints from "express-list-endpoints";
import { initTaskScheduler } from "./services/taskScheduler.js";

// ---------------- Local Server & Background Services ----------------

if (!isVercel) {
  initTaskScheduler();
}

const PORT = process.env.PORT || 5000;

if (!isVercel) {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT} with Supabase PostgreSQL`);
    console.log("📋 Registered Express Routes:");
    console.table(listEndpoints(app));
  });
}

export default app;
