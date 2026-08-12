import mongoose from "mongoose";
import { getAdminModels } from "./models/Admin.js";
import { getRoleModel } from "./models/Role.js";
import dotenv from 'dotenv';

dotenv.config();

const run = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || "mongodb+srv://vvsaiganesh:Ganesh123@cluster0.n1bgl.mongodb.net/Aspire_Admin_Dashboard?retryWrites=true&w=majority&appName=Cluster0";
        await mongoose.connect(mongoUri);
        console.log("Connected to DB");

        const { Admin, SupremeAdmin } = getAdminModels();
        const Role = getRoleModel();

        const roles = await Role.find({});
        console.log("\n--- ROLES ---");
        roles.forEach(r => {
            console.log(`Role: ${r.name} (ID: ${r._id}), Type: ${r.type}, ReportsTo: ${r.reportsTo}`);
        });

        const admins = await Admin.find({});
        console.log("\n--- ADMINS ---");
        admins.forEach(a => {
            console.log(`Admin: ${a.name}, Role: ${a.role}`);
        });

        const supreme = await SupremeAdmin.find({});
        console.log("\n--- SUPREME ---");
        supreme.forEach(s => {
            console.log(`Supreme: ${s.name}`);
        });

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
};

run();
