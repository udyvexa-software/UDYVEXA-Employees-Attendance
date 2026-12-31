// controllers/authController.js
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { supabase } from "../config/supabaseClient.js";
import { extractAdminProfileFields } from "../utils/adminProfileFields.js";
import { getTeamMemberIds } from "../utils/teamLeadHelper.js";

dotenv.config();

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  const isProduction =
    process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  if (!secret) {
    if (isProduction) {
      throw new Error("CRITICAL: JWT_SECRET environment variable is not configured.");
    }
    return "dev_only_fallback_secret_key_change_in_prod";
  }
  return secret;
};

// Helper to format admin response with both _id and id for compatibility
const formatAdminRecord = (admin, teamMemberIds = []) => {
  if (!admin) return null;
  const { employeeId, doj, hybridEnabled, isTeamLead, cleanPermissions } =
    extractAdminProfileFields(admin);
  return {
    _id: admin.id,
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role || "Admin",
    employeeId,
    doj,
    hybridEnabled,
    isTeamLead,
    teamMemberIds: isTeamLead ? teamMemberIds : [],
    profilePicture: admin.profile_picture || admin.profilePicture || "",
    permissions: cleanPermissions,
    status: admin.status || "active",
    department: admin.department || "",
    designation: admin.designation || "",
    phone: admin.phone || "",
    createdAt: admin.created_at || admin.createdAt,
  };
};

const getAuthCookieOptions = () => {
  const isProduction =
    process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  const sameSite = process.env.COOKIE_SAME_SITE || "lax";

  return {
    httpOnly: true,
    secure: isProduction,
    path: "/",
    sameSite,
    maxAge: 12 * 60 * 60 * 1000,
  };
};

// 🟢 Login Controller
export const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      console.warn("❌ Login failed: Missing email or password");
      return res.status(400).json({ message: "Email and password are required" });
    }

    const cookieOptions = getAuthCookieOptions();

    // Query Supabase for admin record by email
    const { data: admin, error } = await supabase
      .from("admins")
      .select("*")
      .ilike("email", email.trim())
      .single();

    if (error || !admin) {
      console.warn(`❌ Login failed: Admin not found (${email})`);
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (admin.status && String(admin.status).toLowerCase() !== "active") {
      console.warn(`❌ Login blocked for inactive account: ${email}`);
      return res.status(403).json({ message: "Account is inactive. Please contact an administrator." });
    }

    const match = await bcrypt.compare(password, admin.password_hash || admin.passwordHash || "");

    if (!match) {
      console.warn(`❌ Invalid credentials: ${email}`);
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        id: admin.id,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions || {},
      },
      getJwtSecret(),
      { expiresIn: "12h" }
    );

    res.cookie("admin_token", token, cookieOptions);
    console.log(`✅ Login successful: ${email} (${admin.role})`);

    const { isTeamLead } = extractAdminProfileFields(admin);
    const teamMemberIds = isTeamLead
      ? await getTeamMemberIds(admin.id).catch(() => [])
      : [];

    return res.json(formatAdminRecord(admin, teamMemberIds));
  } catch (err) {
    console.error("❌ Internal server error during login:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// 🔒 Verify Token Middleware
export const verifyAuth = async (req, res, next) => {
  try {
    const authHeader = req.get("authorization");
    const rawHeaderToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : authHeader?.trim();
    const headerToken =
      rawHeaderToken && rawHeaderToken !== "undefined" && rawHeaderToken !== "null"
        ? rawHeaderToken
        : null;
    const token = req.cookies?.admin_token || headerToken;

    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (err) {
      console.warn("❌ Authentication failed: Invalid or expired token");
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    const { data: admin, error } = await supabase
      .from("admins")
      .select("*")
      .eq("id", decoded.id)
      .single();

    if (error || !admin) {
      console.warn("❌ Authentication failed: Admin not found in Supabase");
      return res.status(401).json({ message: "Session invalid: Admin not found" });
    }

    if (admin.status && String(admin.status).toLowerCase() !== "active") {
      console.warn("❌ Authentication blocked: Admin account inactive");
      return res.status(401).json({ message: "Account is inactive" });
    }

    const { isTeamLead } = extractAdminProfileFields(admin);
    const teamMemberIds = isTeamLead
      ? await getTeamMemberIds(admin.id).catch(() => [])
      : [];

    req.admin = formatAdminRecord(admin, teamMemberIds);
    next();
  } catch (err) {
    console.error("❌ Authentication error:", err.message);
    return res
      .status(401)
      .json({ message: "Authentication required or token invalid", error: err.message });
  }
};

// 🚪 Logout
export const logout = (req, res) => {
  const { httpOnly, secure, sameSite, path } = getAuthCookieOptions();

  res.clearCookie("admin_token", {
    httpOnly,
    secure,
    sameSite,
    path,
  });

  res.json({ message: "Logout successful" });
};

// 🏗️ Create Supreme Admin (bootstrap only when no Supreme admin exists)
export const createSupremeAdmin = async (req, res) => {
  try {
    const { data: existingSupreme, error: checkErr } = await supabase
      .from("admins")
      .select("id")
      .eq("role", "Supreme")
      .limit(1);

    if (checkErr) {
      return res.status(500).json({ message: "Failed to verify existing Supreme admins" });
    }

    if (existingSupreme && existingSupreme.length > 0) {
      return res.status(403).json({
        message: "Forbidden: Supreme Admin bootstrap is disabled because a Supreme Admin already exists.",
      });
    }

    const { name, email, password } = req.body || {};

    if (!name || !email || !password)
      return res
        .status(400)
        .json({ message: "Name, email and password required" });

    const { data: existing } = await supabase
      .from("admins")
      .select("id")
      .ilike("email", email.trim())
      .maybeSingle();

    if (existing)
      return res.status(400).json({ message: "Admin with this email already exists" });

    const passwordHash = await bcrypt.hash(password, 10);

    const { data: created, error } = await supabase
      .from("admins")
      .insert([
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password_hash: passwordHash,
          role: "Supreme",
          permissions: {
            attendance: true,
            "leave-management": true,
            tasks: true,
            payroll: true,
            recruitments: true,
            "placed-employees": true,
            collaborations: true,
            security: true,
            mouUploads: true,
          },
        },
      ])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ message: "Error creating supreme admin", error: error.message });
    }

    console.log(`✅ Supreme admin created: ${email}`);
    res.json({ message: "Supreme admin created", data: formatAdminRecord(created) });
  } catch (err) {
    console.error("❌ Error creating supreme admin:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// Return authenticated admin info
export const getMe = (req, res) => {
  res.json(req.admin);
};
