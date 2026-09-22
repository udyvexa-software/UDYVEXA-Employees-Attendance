// Backend/scripts/migrateMongoToSupabase.js
import dotenv from "dotenv";
import { supabase } from "../config/supabaseClient.js";

dotenv.config();

/**
 * Utility script to verify Supabase connectivity and seed initial admin if table is empty.
 */
async function verifyAndSeedSupabase() {
  console.log("🚀 Verifying Supabase PostgreSQL connection...");
  
  try {
    const { data: admins, error } = await supabase.from("admins").select("id, email, name, role").limit(5);

    if (error) {
      console.error("❌ Error querying Supabase admins table:", error.message);
      console.log("💡 Make sure you have executed `Backend/config/supabase_schema.sql` in your Supabase SQL Editor.");
      process.exit(1);
    }

    console.log(`✅ Supabase connection verified! Found ${admins.length} admin accounts.`);

    if (admins.length === 0) {
      console.log("🌱 Seeding default Supreme Admin account into Supabase...");
      const bcrypt = (await import("bcrypt")).default;
      const defaultPasswordHash = await bcrypt.hash("Admin@123", 10);

      const { data: createdAdmin, error: seedError } = await supabase.from("admins").insert([{
        name: "Supreme Admin",
        email: "supreme@aspirenext.in",
        password_hash: defaultPasswordHash,
        role: "Supreme",
        profile_picture: "",
        permissions: {
          attendance: true,
          exams: true,
          studentLeads: true,
          scholarships: true,
          collaborations: true,
          recruitments: true,
          security: true,
          mouUploads: true,
          tasks: true,
          "academic-partners": true,
          frp: true,
          payroll: true
        }
      }]).select().single();

      if (seedError) {
        console.error("❌ Error seeding default admin:", seedError.message);
      } else {
        console.log("✅ Seeded default Supreme Admin account:", createdAdmin.email);
      }
    }
  } catch (err) {
    console.error("❌ Unexpected error during migration check:", err);
  }
}

verifyAndSeedSupabase();
