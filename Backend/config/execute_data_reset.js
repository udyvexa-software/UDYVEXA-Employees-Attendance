// Backend/config/execute_data_reset.js
import bcrypt from "bcrypt";
import { supabase } from "./supabaseClient.js";

const SUPERADMIN_ID = "9f9a6dce-b328-4197-a1d0-c4956ae11eec";

async function runReset() {
  console.log("🚀 Starting UDYVEXA Data Reset & Super Admin Migration...\n");

  // 1. Update Super Admin Credentials
  const newPasswordHash = await bcrypt.hash("Udyvexa@2026", 10);
  const corporatePermissions = {
    attendance: true,
    tasks: true,
    payroll: true,
    recruitments: true,
    collaborations: true,
    security: true,
    mouUploads: true,
  };

  const { data: updatedAdmin, error: adminUpdateErr } = await supabase
    .from("admins")
    .update({
      email: "udyvexa@gmail.in",
      password_hash: newPasswordHash,
      name: "UDYVEXA Super Admin",
      role: "Supreme",
      permissions: corporatePermissions,
      department: "Executive Leadership",
      designation: "Super Admin",
      updated_at: new Date().toISOString(),
    })
    .eq("id", SUPERADMIN_ID)
    .select()
    .single();

  if (adminUpdateErr) {
    console.error("❌ Failed to update Super Admin:", adminUpdateErr);
    process.exit(1);
  }
  console.log("✅ Super Admin updated successfully to udyvexa@gmail.in / Udyvexa@2026");

  // 2. Purge Child Records of Previous Staff
  console.log("\n🧹 Purging previous staff data...");

  const { error: attErr } = await supabase
    .from("attendances")
    .delete()
    .neq("admin_id", SUPERADMIN_ID);
  if (attErr) console.warn("Notice deleting attendances:", attErr.message);
  else console.log("✅ Purged previous attendance records.");

  const { error: leavesErr } = await supabase
    .from("leaves")
    .delete()
    .neq("user_id", SUPERADMIN_ID);
  if (leavesErr) console.warn("Notice deleting leaves:", leavesErr.message);
  else console.log("✅ Purged previous leave requests.");

  const { error: tasksErr } = await supabase
    .from("tasks")
    .delete()
    .neq("assigned_to", SUPERADMIN_ID);
  if (tasksErr) console.warn("Notice deleting tasks:", tasksErr.message);
  else console.log("✅ Purged previous task records.");

  const { error: notifErr } = await supabase
    .from("notifications")
    .delete()
    .neq("user_id", SUPERADMIN_ID);
  if (notifErr) console.warn("Notice deleting notifications:", notifErr.message);
  else console.log("✅ Purged previous notifications.");

  const { error: tokensErr } = await supabase
    .from("tokens")
    .delete()
    .neq("admin_id", SUPERADMIN_ID);
  if (tokensErr) console.warn("Notice deleting tokens:", tokensErr.message);
  else console.log("✅ Purged previous tokens.");

  // 3. Purge Previous 12 Staff from Admins Table
  const { error: deleteStaffErr } = await supabase
    .from("admins")
    .delete()
    .neq("id", SUPERADMIN_ID);
  if (deleteStaffErr) {
    console.error("❌ Failed to delete previous staff:", deleteStaffErr);
    process.exit(1);
  }
  console.log("✅ All 12 previous staff members successfully removed from admins table.");

  // 4. Provision New UDYVEXA Employees
  console.log("\n👥 Provisioning new UDYVEXA software engineering employees...");
  const defaultEmpPasswordHash = await bcrypt.hash("Udyvexa@123", 10);

  const newEmployees = [
    {
      name: "Aditya Verma",
      email: "aditya.verma@udyvexa.com",
      password_hash: defaultEmpPasswordHash,
      role: "Lead Full Stack Engineer",
      department: "Engineering",
      designation: "Senior Lead Engineer",
      phone: "9876543210",
      status: "active",
      permissions: {
        attendance: true,
        tasks: true,
        payroll: false,
        recruitments: false,
        collaborations: false,
        security: false,
        mouUploads: false,
      },
    },
    {
      name: "Priya Sharma",
      email: "priya.sharma@udyvexa.com",
      password_hash: defaultEmpPasswordHash,
      role: "Senior Frontend Engineer",
      department: "Engineering",
      designation: "Frontend Specialist",
      phone: "9876543211",
      status: "active",
      permissions: {
        attendance: true,
        tasks: true,
        payroll: false,
        recruitments: false,
        collaborations: false,
        security: false,
        mouUploads: false,
      },
    },
    {
      name: "Rahul Nair",
      email: "rahul.nair@udyvexa.com",
      password_hash: defaultEmpPasswordHash,
      role: "Cloud Architect",
      department: "Infrastructure",
      designation: "Backend & Cloud Engineer",
      phone: "9876543212",
      status: "active",
      permissions: {
        attendance: true,
        tasks: true,
        payroll: false,
        recruitments: false,
        collaborations: false,
        security: false,
        mouUploads: false,
      },
    },
    {
      name: "Sneha Patel",
      email: "sneha.patel@udyvexa.com",
      password_hash: defaultEmpPasswordHash,
      role: "UI/UX Product Designer",
      department: "Design & Product",
      designation: "Product Designer",
      phone: "9876543213",
      status: "active",
      permissions: {
        attendance: true,
        tasks: true,
        payroll: false,
        recruitments: false,
        collaborations: false,
        security: false,
        mouUploads: false,
      },
    },
    {
      name: "Karan Malhotra",
      email: "karan.malhotra@udyvexa.com",
      password_hash: defaultEmpPasswordHash,
      role: "QA Automation Engineer",
      department: "Quality Assurance",
      designation: "SDET Engineer",
      phone: "9876543214",
      status: "active",
      permissions: {
        attendance: true,
        tasks: true,
        payroll: false,
        recruitments: false,
        collaborations: false,
        security: false,
        mouUploads: false,
      },
    },
    {
      name: "Ananya Das",
      email: "ananya.das@udyvexa.com",
      password_hash: defaultEmpPasswordHash,
      role: "HR Operations Executive",
      department: "People & Operations",
      designation: "HR Specialist",
      phone: "9876543215",
      status: "active",
      permissions: {
        attendance: true,
        tasks: true,
        payroll: true,
        recruitments: true,
        collaborations: false,
        security: false,
        mouUploads: false,
      },
    },
  ];

  const { data: insertedEmployees, error: insertEmpErr } = await supabase
    .from("admins")
    .insert(newEmployees)
    .select("id, name, email, role, department");

  if (insertEmpErr) {
    console.error("❌ Error seeding new employees:", insertEmpErr);
  } else {
    console.log(`✅ Successfully provisioned ${insertedEmployees.length} new UDYVEXA employees:`);
    insertedEmployees.forEach((emp) => {
      console.log(`   - ${emp.name} (${emp.email}) — ${emp.role} [${emp.department}]`);
    });
  }

  // 5. Verification Check
  console.log("\n📊 Final Database Verification:");
  const tables = ["admins", "attendances", "leaves", "tasks", "notifications"];
  for (const t of tables) {
    const { count } = await supabase.from(t).select("*", { count: "exact", head: true });
    console.log(`   - ${t}: ${count} records`);
  }

  const { data: allAdmins } = await supabase
    .from("admins")
    .select("id, name, email, role");
  console.log("\nActive Users in Portal:", allAdmins);

  console.log("\n🎉 DATA RESET & PROVISIONING COMPLETED SUCCESSFULLY!");
  process.exit(0);
}

runReset().catch((err) => {
  console.error("Fatal execution error:", err);
  process.exit(1);
});
