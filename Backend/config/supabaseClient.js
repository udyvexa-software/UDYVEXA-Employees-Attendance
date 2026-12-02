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

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

export default supabase;
