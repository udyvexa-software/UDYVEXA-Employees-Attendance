// controllers/authController.js
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { supabase } from "../config/supabaseClient.js";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret_key_aspirenext";

// Helper to format admin response with both _id and id for compatibility
const formatAdminRecord = (admin) => {
  if (!admin) return null;
  return {
    _id: admin.id,
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role || "Admin",
    profilePicture: admin.profile_picture || admin.profilePicture || "",
    permissions: admin.permissions || {},
    status: admin.status || "active",
    department: admin.department || "",
    designation: admin.designation || "",
    phone: admin.phone || "",
    createdAt: admin.created_at || admin.createdAt,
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

    const isProduction = process.env.NODE_ENV === "production";
    const cookieOptions = {
      httpOnly: true,
      secure: isProduction,
      path: "/",
      sameSite: isProduction ? "none" : "lax",
      maxAge: 12 * 60 * 60 * 1000,
    };

    // Query Supabase for admin record by email
    const { data: admin, error } = await supabase
      .from("admins")
      .select("*")
      .ilike("email", email.trim())
      .single();

    if (error || !admin) {
      console.warn(`❌ Login failed: Admin not found (${email})`);
      return res.status(404).json({ message: "Admin not found" });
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
      JWT_SECRET,
      { expiresIn: "12h" }
    );

    res.cookie("admin_token", token, cookieOptions);
    console.log(`✅ Login successful: ${email} (${admin.role})`);

    return res.json(formatAdminRecord(admin));
  } catch (err) {
    console.error("❌ Internal server error during login:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// 🔒 Verify Token Middleware
export const verifyAuth = async (req, res, next) => {
  try {
    const authHeader = req.get("authorization") || req.cookies?.admin_token;
    const token =
      req.cookies?.admin_token ||
      (authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : authHeader);

    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      console.warn("❌ Authentication failed: Invalid token");
      return res.status(403).json({ message: "Invalid token" });
    }

    const { data: admin, error } = await supabase
      .from("admins")
      .select("*")
      .eq("id", decoded.id)
      .single();

    if (error || !admin) {
      console.warn("❌ Authentication failed: Admin not found in Supabase");
      return res.status(404).json({ message: "Admin not found" });
    }

    req.admin = formatAdminRecord(admin);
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
  const isProduction = process.env.NODE_ENV === "production";

  res.clearCookie("admin_token", {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  });

  res.json({ message: "Logout successful" });
};

// 🏗️ Create Supreme Admin
export const createSupremeAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res
        .status(400)
        .json({ message: "Name, email and password required" });

    const { data: existing } = await supabase
      .from("admins")
      .select("id")
      .ilike("email", email.trim())
      .single();

    if (existing)
      return res.status(400).json({ message: "Supreme admin already exists" });

    const passwordHash = await bcrypt.hash(password, 10);

    const { data: created, error } = await supabase
      .from("admins")
      .insert([
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password_hash: passwordHash,
          role: "Supreme",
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
