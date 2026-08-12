import { getRoleModel } from "../models/Role.js";
import { getAdminModels } from "../models/Admin.js";

// Get all roles
export const getRoles = async (req, res) => {
  try {
    const Role = getRoleModel();
    const roles = await Role.find().sort({ createdAt: 1 }).lean();
    res.json({ data: roles });
  } catch (err) {
    console.error("Get roles error:", err);
    res.status(500).json({ message: "Failed to fetch roles" });
  }
};

// Create a new role
export const createRole = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can create roles" });
    }

    const Role = getRoleModel();
    const { name, type, reportsTo } = req.body;

    if (!name) return res.status(400).json({ message: "Role name is required" });

    const existing = await Role.findOne({ name });
    if (existing) return res.status(400).json({ message: "Role already exists" });

    const role = await Role.create({
      name,
      type: type || "Employee",
      reportsTo: reportsTo || null,
    });

    res.json({ message: "Role created", data: role });
  } catch (err) {
    console.error("Create role error:", err);
    res.status(500).json({ message: "Failed to create role" });
  }
};

// Update role (specifically for hierarchy or name changes)
export const updateRole = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can update roles" });
    }

    const Role = getRoleModel();
    const { id } = req.params;
    const { name, type, reportsTo } = req.body;

    const role = await Role.findById(id);
    if (!role) return res.status(404).json({ message: "Role not found" });

    if (name) role.name = name;
    if (type) role.type = type;
    
    // Explicitly handle null for removing a manager
    if (reportsTo !== undefined) role.reportsTo = reportsTo;

    await role.save();
    res.json({ message: "Role updated", data: role });
  } catch (err) {
    console.error("Update role error:", err);
    res.status(500).json({ message: "Failed to update role" });
  }
};

// Delete role
export const deleteRole = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can delete roles" });
    }

    const Role = getRoleModel();
    const { id } = req.params;

    const children = await Role.find({ reportsTo: id });
    if (children.length > 0) {
      return res.status(400).json({ 
        message: "Cannot delete this role because other roles report to it. Please reassign them first." 
      });
    }

    await Role.findByIdAndDelete(id);
    res.json({ message: "Role deleted" });
  } catch (err) {
    console.error("Delete role error:", err);
    res.status(500).json({ message: "Failed to delete role" });
  }
};

// Get assigners for a specific user (based on their role)
export const getAssigners = async (req, res) => {
  try {
    const { Admin, SupremeAdmin } = getAdminModels();
    const Role = getRoleModel();
    
    const requestingUserRoleName = req.admin?.role;

    // 1. Always fetch Supreme Admins
    const supremeAdmins = await SupremeAdmin.find({}, "name email role");

    // 2. Determine if the user has a "Manager"
    let potentialManagers = [];

    const userRoleObj = await Role.findOne({ name: requestingUserRoleName });

    if (userRoleObj && userRoleObj.reportsTo) {
      const managerRole = await Role.findById(userRoleObj.reportsTo);
      if (managerRole) {
        potentialManagers = await Admin.find({ role: managerRole.name }, "name email role");
      }
    }

    const assigners = [
      ...supremeAdmins.map(a => ({ _id: a._id, name: a.name, role: "Supreme Admin", type: "Supreme" })),
      ...potentialManagers.map(a => ({ _id: a._id, name: a.name, role: a.role, type: "Manager" }))
    ];

    res.json({ data: assigners });

  } catch (err) {
    console.error("Get assigners error:", err);
    res.status(500).json({ message: "Failed to fetch assigners" });
  }
};
