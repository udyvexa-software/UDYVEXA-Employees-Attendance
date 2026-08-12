// controllers/authController.js
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { getAdminModels } from "../models/Admin.js";
import dotenv from "dotenv";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret_key_aspirenext";

// 🟢 Login Controller (Cookie-based)
export const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      console.warn("❌ Login failed: Missing email or password");
      return res.status(400).json({ message: "Email and password are required" });
    }

    const { Admin, SupremeAdmin } = getAdminModels();
    const isProduction = process.env.NODE_ENV === "production";

    const cookieOptions = {
      httpOnly: true,
      secure: isProduction,
      path: "/",
      sameSite: isProduction ? "none" : "lax",
      maxAge: 12 * 60 * 60 * 1000,
    };

    // 1. Check Supreme Admin
    let admin = await SupremeAdmin.findOne({ email });

    if (admin) {
      const match = await bcrypt.compare(password, admin.passwordHash);

      if (!match) {
        console.warn(`❌ Invalid credentials: ${email}`);
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = jwt.sign(
        { id: admin._id, email, role: "Supreme" },
        JWT_SECRET,
        { expiresIn: "1d" }
      );

      res.cookie("admin_token", token, cookieOptions);
      console.log(`✅ Login successful: ${email} (Supreme)`);

      return res.json({
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: "Supreme",
        profilePicture: admin.profilePicture,
        permissions: admin.permissions || {},
      });
    }

    // 2. Check Normal Admin
    admin = await Admin.findOne({ email });

    if (!admin) {
      console.warn(`❌ Login failed: Admin not found (${email})`);
      return res.status(404).json({ message: "Admin not found" });
    }

    const match = await admin.comparePassword(password);

    if (!match) {
      console.warn(`❌ Invalid credentials: ${email}`);
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: admin._id, email, role: "Admin", permissions: admin.permissions },
      JWT_SECRET,
      { expiresIn: "12h" }
    );

    res.cookie("admin_token", token, cookieOptions);
    console.log(`✅ Login successful: ${email}`);

    res.json({
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      role: "Admin",
      profilePicture: admin.profilePicture,
      permissions: admin.permissions || {},
    });
  } catch (err) {
    console.error("❌ Internal server error during login:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// 🔒 Verify Token (via Cookies)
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

    const { Admin, SupremeAdmin } = getAdminModels();

    let admin = null;
    if (decoded.role === "Supreme") {
      admin = await SupremeAdmin.findById(decoded.id).select("-passwordHash").lean();
      if (!admin) admin = await Admin.findById(decoded.id).select("-passwordHash").lean();
    } else {
      admin = await Admin.findById(decoded.id).select("-passwordHash").lean();
      if (!admin) admin = await SupremeAdmin.findById(decoded.id).select("-passwordHash").lean();
    }

    if (!admin) {
      console.warn("❌ Authentication failed: Admin not found");
      return res.status(404).json({ message: "Admin not found" });
    }

    if (!admin.id && admin._id) {
      admin.id = admin._id;
    }

    req.admin = admin;
    next();
  } catch (err) {
    console.error("❌ Authentication error:", err.message);
    return res.status(401).json({ message: "Authentication required or token invalid", error: err.message });
  }
};

// 🚪 Logout (clear cookie)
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
    const { SupremeAdmin } = getAdminModels();
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res
        .status(400)
        .json({ message: "Name, email and password required" });

    const existing = await SupremeAdmin.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "Supreme admin already exists" });

    const passwordHash = await bcrypt.hash(password, 10);
    await SupremeAdmin.create({ name, email, passwordHash });

    console.log(`✅ Supreme admin created: ${email}`);
    res.json({ message: "Supreme admin created" });
  } catch (err) {
    console.error("❌ Error creating supreme admin:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// Return authenticated admin info
export const getMe = (req, res) => {
  res.json(req.admin);
};
