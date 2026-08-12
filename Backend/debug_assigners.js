import mongoose from "mongoose";
import { getAdminModels } from "./models/Admin.js";
import { getRoleModel } from "./models/Role.js";
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const run = async () => {
    try {
        await mongoose.connect("mongodb+srv://vvsaiganesh:Ganesh123@cluster0.n1bgl.mongodb.net/Aspire_Admin_Dashboard?retryWrites=true&w=majority&appName=Cluster0");
        console.log("Connected to DB");

        const { Admin, SupremeAdmin } = getAdminModels();
        const Role = getRoleModel();

        // 1. Fetch BDE Role (Employee)
        // Adjust "BDE" to whatever the employee role name is if different
        const bdeRole = await Role.findOne({ type: "Employee" }); 
        if (!bdeRole) {
            console.log("No Employee role found.");
            return;
        }
        console.log(`Testing with Employee Role: ${bdeRole.name} (Reports To: ${bdeRole.reportsTo})`);

        // 2. Simulate getAssigners logic
        let managers = [];
        let currentRole = bdeRole;
        const processedRoleIds = new Set();

        while (currentRole && currentRole.reportsTo) {
            const reportId = currentRole.reportsTo.toString();
            console.log(`  -> Reports to Role ID: ${reportId}`);
            
            if (processedRoleIds.has(reportId)) {
                console.log("  -> Cycle detected, stopping.");
                break;
            }
            processedRoleIds.add(reportId);

            const managerRole = await Role.findById(reportId);
            if (managerRole) {
                console.log(`  -> Found Manager Role: ${managerRole.name} (Type: ${managerRole.type})`);
                
                // Find Admins with this role
                const admins = await Admin.find({ role: managerRole.name });
                console.log(`  -> Found ${admins.length} admins with role "${managerRole.name}": ${admins.map(a => a.name).join(", ")}`);
                
                managers.push(...admins);
                currentRole = managerRole;
            } else {
                console.log("  -> Manager Role not found in DB!");
                break;
            }
        }

        console.log("Final Managers List:", managers.map(m => m.name));

        // 3. Check for "BDM" admins explicitly
        const bdmAdmins = await Admin.find({ role: "BDM" });
        console.log(`\nExplicit Check - Admins with role 'BDM': ${bdmAdmins.length}`);
        bdmAdmins.forEach(a => console.log(` - ${a.name} (${a.email})`));

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
};

run();
