// Backend/scripts/importDataToNewSupabase.js
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config();

const NEW_SUPABASE_URL = process.env.SUPABASE_URL || "https://mvcclxslqbmpvyninpeb.supabase.co";
const NEW_SUPABASE_SECRET = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || "";

const supabase = createClient(NEW_SUPABASE_URL, NEW_SUPABASE_SECRET, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const exportDir = "C:/Users/Lenovo/.gemini/antigravity/brain/de82f6f0-1f10-4f44-89a6-a3a87e757cb3/scratch/exported_data";

async function importData() {
  console.log("🚀 Starting data transfer to new Supabase project...");

  // Check connection to admins table
  const testCheck = await supabase.from("admins").select("id").limit(1);
  if (testCheck.error) {
    console.error("❌ Cannot query 'admins' table in new Supabase:", testCheck.error.message);
    console.log("👉 Please make sure you have executed `Backend/config/full_schema_migration.sql` in your Supabase SQL Editor first!");
    process.exit(1);
  }

  // 1. Admins
  const adminsFile = path.join(exportDir, "admins.json");
  if (fs.existsSync(adminsFile)) {
    const admins = JSON.parse(fs.readFileSync(adminsFile, "utf-8"));
    console.log(`📥 Importing ${admins.length} admins...`);
    const { error } = await supabase.from("admins").upsert(admins, { onConflict: "id" });
    if (error) console.error("Error importing admins:", error.message);
    else console.log("✅ Admins imported successfully!");
  }

  // 2. Attendances
  const attendancesFile = path.join(exportDir, "attendances.json");
  if (fs.existsSync(attendancesFile)) {
    const attendances = JSON.parse(fs.readFileSync(attendancesFile, "utf-8"));
    console.log(`📥 Importing ${attendances.length} attendance records in batches...`);
    const batchSize = 100;
    for (let i = 0; i < attendances.length; i += batchSize) {
      const batch = attendances.slice(i, i + batchSize);
      const { error } = await supabase.from("attendances").upsert(batch, { onConflict: "id" });
      if (error) console.error(`Error importing attendances batch ${i}:`, error.message);
    }
    console.log("✅ Attendance records imported successfully!");
  }

  // 3. Leaves
  const leavesFile = path.join(exportDir, "leaves.json");
  if (fs.existsSync(leavesFile)) {
    const leaves = JSON.parse(fs.readFileSync(leavesFile, "utf-8"));
    console.log(`📥 Importing ${leaves.length} leave records...`);
    const { error } = await supabase.from("leaves").upsert(leaves, { onConflict: "id" });
    if (error) console.error("Error importing leaves:", error.message);
    else console.log("✅ Leaves imported successfully!");
  }

  // 4. Tasks
  const tasksFile = path.join(exportDir, "tasks.json");
  if (fs.existsSync(tasksFile)) {
    const tasks = JSON.parse(fs.readFileSync(tasksFile, "utf-8"));
    console.log(`📥 Importing ${tasks.length} task records...`);
    const { error } = await supabase.from("tasks").upsert(tasks, { onConflict: "id" });
    if (error) console.error("Error importing tasks:", error.message);
    else console.log("✅ Tasks imported successfully!");
  }

  // 5. Notifications
  const notifsFile = path.join(exportDir, "notifications.json");
  if (fs.existsSync(notifsFile)) {
    const notifs = JSON.parse(fs.readFileSync(notifsFile, "utf-8"));
    console.log(`📥 Importing ${notifs.length} notifications...`);
    const { error } = await supabase.from("notifications").upsert(notifs, { onConflict: "id" });
    if (error) console.error("Error importing notifications:", error.message);
    else console.log("✅ Notifications imported successfully!");
  }

  console.log("\n🎉 All existing data has been transferred to the new database!");
}

importData().catch(console.error);
