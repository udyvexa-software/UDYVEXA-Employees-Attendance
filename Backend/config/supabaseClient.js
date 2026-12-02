import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config(); // fallback to current working directory .env

const isProduction =
  process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

const supabaseUrl = (process.env.SUPABASE_URL || "").trim();
const supabaseKey = (
  isProduction
    ? process.env.SUPABASE_SERVICE_ROLE_KEY || ""
    : process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.SUPABASE_KEY ||
      ""
).trim();

if (!supabaseUrl || !supabaseKey) {
  const missing = [];
  if (!supabaseUrl) missing.push("SUPABASE_URL");
  if (!supabaseKey) {
    missing.push(
      isProduction
        ? "SUPABASE_SERVICE_ROLE_KEY"
        : "SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_ANON_KEY)"
    );
  }
  throw new Error(
    `CRITICAL: Missing required Supabase environment variable(s): ${missing.join(", ")}`
  );
}

/**
 * Detects whether a Supabase key is a service_role/secret key vs anon/publishable key
 * without exposing any secret value.
 */
export const detectSupabaseKeyRole = (key) => {
  if (!key) return "missing";
  if (key.startsWith("sb_secret_")) return "service_role";
  if (key.startsWith("sb_publishable_")) return "anon_publishable";

  const parts = key.split(".");
  if (parts.length === 3) {
    try {
      const payloadJson = Buffer.from(parts[1], "base64url").toString("utf8");
      const payload = JSON.parse(payloadJson);
      if (payload?.role) return String(payload.role);
    } catch {
      // Ignore malformed JWT segments
    }
  }
  return "unknown";
};

export const supabaseKeyRole = detectSupabaseKeyRole(supabaseKey);

if (isProduction && supabaseKeyRole === "anon_publishable") {
  console.error(
    "⚠️ CRITICAL MISCONFIGURATION: SUPABASE_SERVICE_ROLE_KEY is set to a publishable/anon key. RLS will block backend writes (e.g. creating holidays). Replace it with the Supabase service_role/secret key."
  );
} else if (isProduction && supabaseKeyRole === "anon") {
  console.error(
    "⚠️ CRITICAL MISCONFIGURATION: SUPABASE_SERVICE_ROLE_KEY has JWT role 'anon'. RLS will block backend writes. Replace it with the Supabase service_role secret key."
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

export default supabase;
