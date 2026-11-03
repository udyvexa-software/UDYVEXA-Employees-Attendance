// controllers/studentOnboardingController.js
import { supabase } from "../config/supabaseClient.js";
import * as XLSX from "xlsx";

/**
 * Helper to generate a unique human-friendly student ID fallback
 * format: ASP-XXXXX (5 random digits or timestamp portion)
 */
export const generateFallbackStudentId = () => {
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `ASP-${rand}`;
};

/**
 * Normalize mobile to 10 digits
 * Strips +91, 12-digit leading 91, or 11-digit leading 0 safely
 */
export const normalizeMobile = (mobile) => {
  if (!mobile) return "";
  let clean = String(mobile).trim().replace(/[\s-]/g, "");
  if (clean.startsWith("+91")) {
    clean = clean.slice(3);
  } else if (clean.length > 10 && clean.startsWith("91")) {
    clean = clean.slice(2);
  } else if (clean.length > 10 && clean.startsWith("0")) {
    clean = clean.slice(1);
  }
  return clean;
};

/**
 * Validate 10-digit Indian Mobile Number
 * Starts with 6, 7, 8, 9 and has exactly 10 digits
 */
export const isValidIndianMobile = (mobile) => {
  if (!mobile) return false;
  const clean = normalizeMobile(mobile);
  return /^[6-9]\d{9}$/.test(clean);
};

/**
 * Validate Email address format
 */
export const isValidEmail = (email) => {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim().toLowerCase());
};

/**
 * Normalize and parse Date to YYYY-MM-DD
 */
export const normalizeDate = (val) => {
  if (!val) return null;

  // If it's an Excel serial date number
  if (typeof val === "number") {
    // Excel base date is Dec 30 1899
    const utcDays = Math.floor(val - 25569);
    const date = new Date(utcDays * 86400 * 1000);
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const day = String(date.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const str = String(val).trim();
  // Check YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) return str;
  }

  // Check DD-MM-YYYY or DD/MM/YYYY
  const dmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    const day = String(dmy[1]).padStart(2, "0");
    const month = String(dmy[2]).padStart(2, "0");
    const year = dmy[3];
    return `${year}-${month}-${day}`;
  }

  // Check MM-DD-YYYY or MM/DD/YYYY
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, "0");
    const day = String(parsed.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  return null;
};

/**
 * 1. GET /api/student-onboarding
 * Supports search, admissionDate filter, pagination (10 per page), sorting
 */
export const getStudents = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 10));
    const search = (req.query.search || "").trim();
    const admissionDate = (req.query.admissionDate || "").trim();

    const offset = (page - 1) * limit;

    let query = supabase
      .from("student_onboarding")
      .select("*", { count: "exact" });

    // Filter by admission_date if specified
    if (admissionDate) {
      query = query.eq("admission_date", admissionDate);
    }

    // Filter by search query (student_name, mobile_number, email, student_id)
    if (search) {
      query = query.or(
        `student_name.ilike.%${search}%,mobile_number.ilike.%${search}%,email.ilike.%${search}%,student_id.ilike.%${search}%`
      );
    }

    query = query
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    const { data: students, count, error } = await query;

    if (error) {
      // Check if table missing error (PGRST205)
      if (error.code === "PGRST205" || error.message?.includes("does not exist") || error.message?.includes("schema cache")) {
        return res.status(200).json({
          success: true,
          data: [],
          totalCount: 0,
          page,
          limit,
          totalPages: 0,
          tableMissing: true,
          message: "The 'student_onboarding' table has not been created in Supabase yet. Please run the provided SQL migration in your Supabase SQL Editor.",
        });
      }
      throw error;
    }

    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / limit);

    return res.json({
      success: true,
      data: students || [],
      totalCount,
      page,
      limit,
      totalPages,
    });
  } catch (error) {
    console.error("Error fetching students:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch student onboarding records",
      error: error.message,
    });
  }
};

/**
 * 2. POST /api/student-onboarding
 * Manual single student creation
 * Name: Required, Mobile: Required, Email: OPTIONAL, Admission Date: Required
 */
export const createStudent = async (req, res) => {
  try {
    const { student_name, mobile_number, email, admission_date } = req.body || {};

    // 1. Validation
    if (!student_name || !String(student_name).trim()) {
      return res.status(400).json({ success: false, message: "Student Name is required" });
    }

    const cleanMobile = normalizeMobile(mobile_number);
    if (!isValidIndianMobile(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mobile number. Please enter a valid 10-digit Indian mobile number starting with 6-9.",
      });
    }

    // Email is OPTIONAL: validate format only if provided
    const rawEmail = (email || "").trim();
    const cleanEmail = rawEmail ? rawEmail.toLowerCase() : null;
    if (cleanEmail) {
      if (!isValidEmail(cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: "Invalid email address format.",
        });
      }
    }

    const cleanAdmissionDate = normalizeDate(admission_date);
    if (!cleanAdmissionDate) {
      return res.status(400).json({
        success: false,
        message: "Valid Admission Date is required (YYYY-MM-DD).",
      });
    }

    // 2. Check for duplicate mobile in DB
    const { data: existingMobile } = await supabase
      .from("student_onboarding")
      .select("id, student_name")
      .eq("mobile_number", cleanMobile)
      .maybeSingle();

    if (existingMobile) {
      return res.status(409).json({
        success: false,
        message: `Mobile number ${cleanMobile} is already registered with student "${existingMobile.student_name}".`,
      });
    }

    // Check for duplicate email in DB ONLY if an email was provided
    if (cleanEmail) {
      const { data: existingEmail } = await supabase
        .from("student_onboarding")
        .select("id, student_name")
        .ilike("email", cleanEmail)
        .maybeSingle();

      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: `Email address ${cleanEmail} is already registered with student "${existingEmail.student_name}".`,
        });
      }
    }

    // 3. Insert record
    const payload = {
      student_name: String(student_name).trim(),
      mobile_number: cleanMobile,
      email: cleanEmail, // null if not provided
      admission_date: cleanAdmissionDate,
    };

    // Attempt insert letting DB generate student_id, fallback to code-generated ID if needed
    let insertResult = await supabase
      .from("student_onboarding")
      .insert([payload])
      .select()
      .single();

    if (insertResult.error && insertResult.error.message?.includes("student_id")) {
      // If student_id trigger/sequence not in DB, supply generated one
      payload.student_id = generateFallbackStudentId();
      insertResult = await supabase
        .from("student_onboarding")
        .insert([payload])
        .select()
        .single();
    }

    if (insertResult.error) {
      throw insertResult.error;
    }

    return res.status(201).json({
      success: true,
      message: "Student onboarded successfully.",
      data: insertResult.data,
    });
  } catch (error) {
    console.error("Error creating student:", error);
    if (error.code === "23505" || error.message?.includes("unique")) {
      return res.status(409).json({
        success: false,
        message: "A student with this mobile number or email already exists in the system.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Failed to onboard student.",
      error: error.message,
    });
  }
};

/**
 * 3. PUT /api/student-onboarding/:id
 * Edit existing student details
 */
export const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const { student_name, mobile_number, email, admission_date } = req.body || {};

    if (!id) {
      return res.status(400).json({ success: false, message: "Student ID is required." });
    }

    // 1. Validation
    if (!student_name || !String(student_name).trim()) {
      return res.status(400).json({ success: false, message: "Student Name is required" });
    }

    const cleanMobile = normalizeMobile(mobile_number);
    if (!isValidIndianMobile(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mobile number. Please enter a valid 10-digit Indian mobile number.",
      });
    }

    // Email is OPTIONAL: validate format only if provided
    const rawEmail = (email || "").trim();
    const cleanEmail = rawEmail ? rawEmail.toLowerCase() : null;
    if (cleanEmail) {
      if (!isValidEmail(cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: "Invalid email address format.",
        });
      }
    }

    const cleanAdmissionDate = normalizeDate(admission_date);
    if (!cleanAdmissionDate) {
      return res.status(400).json({
        success: false,
        message: "Valid Admission Date is required (YYYY-MM-DD).",
      });
    }

    // 2. Check for duplicate mobile on other records
    const { data: existingMobile } = await supabase
      .from("student_onboarding")
      .select("id, student_name")
      .eq("mobile_number", cleanMobile)
      .neq("id", id)
      .maybeSingle();

    if (existingMobile) {
      return res.status(409).json({
        success: false,
        message: `Mobile number ${cleanMobile} is already in use by another student (${existingMobile.student_name}).`,
      });
    }

    // 3. Check for duplicate email on other records ONLY if email provided
    if (cleanEmail) {
      const { data: existingEmail } = await supabase
        .from("student_onboarding")
        .select("id, student_name")
        .ilike("email", cleanEmail)
        .neq("id", id)
        .maybeSingle();

      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: `Email ${cleanEmail} is already in use by another student (${existingEmail.student_name}).`,
        });
      }
    }

    // 4. Update
    const { data: updated, error } = await supabase
      .from("student_onboarding")
      .update({
        student_name: String(student_name).trim(),
        mobile_number: cleanMobile,
        email: cleanEmail,
        admission_date: cleanAdmissionDate,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    if (!updated) {
      return res.status(404).json({ success: false, message: "Student record not found." });
    }

    return res.json({
      success: true,
      message: "Student details updated successfully.",
      data: updated,
    });
  } catch (error) {
    console.error("Error updating student:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update student details.",
      error: error.message,
    });
  }
};

/**
 * 4. DELETE /api/student-onboarding/:id
 * Delete a student record
 */
export const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, message: "Student ID is required." });
    }

    const { data, error } = await supabase
      .from("student_onboarding")
      .delete()
      .eq("id", id)
      .select();

    if (error) throw error;

    if (!data || data.length === 0) {
      return res.status(404).json({ success: false, message: "Student record not found or already deleted." });
    }

    return res.json({
      success: true,
      message: "Student record deleted successfully.",
      deleted: data[0],
    });
  } catch (error) {
    console.error("Error deleting student:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete student record.",
      error: error.message,
    });
  }
};

/**
 * 5. GET /api/student-onboarding/template
 * Download Sample Template (.xlsx)
 */
export const downloadSampleTemplate = (req, res) => {
  try {
    const sampleData = [
      {
        "Student Name": "Aarav Sharma",
        "Mobile Number": "9876543210",
        "Email Address (Optional)": "aarav.sharma@example.com",
        "Admission Date": "2026-11-01",
      },
      {
        "Student Name": "Priya Patel",
        "Mobile Number": "8765432109",
        "Email Address (Optional)": "", // Example with empty email
        "Admission Date": "2026-11-02",
      },
      {
        "Student Name": "Rahul Verma",
        "Mobile Number": "7654321098",
        "Email Address (Optional)": "rahul.verma@example.com",
        "Admission Date": "2026-11-03",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData, {
      header: ["Student Name", "Mobile Number", "Email Address (Optional)", "Admission Date"],
    });

    // Set column widths for readability
    worksheet["!cols"] = [
      { wch: 24 }, // Student Name
      { wch: 18 }, // Mobile Number
      { wch: 30 }, // Email Address (Optional)
      { wch: 18 }, // Admission Date
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Student Template");

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="student_onboarding_sample_template.xlsx"'
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    return res.send(buffer);
  } catch (error) {
    console.error("Error generating sample template:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate sample template",
      error: error.message,
    });
  }
};

/**
 * 6. POST /api/student-onboarding/validate-sheet
 * Parses uploaded Excel/CSV buffer and validates all rows.
 * Email Address is OPTIONAL:
 * - Accepts files with or without Email Address column.
 * - If column exists and cell is empty, stores as null without error.
 * - If email is provided, validates format and ensures no duplicate.
 */
export const validateStudentSheet = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: "Please upload an Excel or CSV file." });
    }

    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return res.status(400).json({ success: false, message: "The uploaded spreadsheet has no sheets." });
    }

    const sheet = workbook.Sheets[sheetName];
    const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    if (!rawRows || rawRows.length === 0) {
      return res.status(400).json({ success: false, message: "The uploaded file is empty. Please add student records." });
    }

    // Verify required columns in header (Student Name, Mobile Number, Admission Date)
    // Email is NOT a mandatory column
    const firstRow = rawRows[0];
    const columnKeys = Object.keys(firstRow).map((k) => k.trim().toLowerCase());

    const hasNameCol = columnKeys.some((k) => k.includes("name"));
    const hasMobileCol = columnKeys.some((k) => k.includes("mobile") || k.includes("phone"));
    const hasEmailCol = columnKeys.some((k) => k.includes("email"));
    const hasDateCol = columnKeys.some((k) => k.includes("admission") || k.includes("date"));

    const missingColumns = [];
    if (!hasNameCol) missingColumns.push("Student Name");
    if (!hasMobileCol) missingColumns.push("Mobile Number");
    if (!hasDateCol) missingColumns.push("Admission Date");

    if (missingColumns.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required column(s): ${missingColumns.join(", ")}. Required columns: "Student Name", "Mobile Number", "Admission Date" (Email Address is optional).`,
      });
    }

    // Flexible column mapper
    const getKey = (row, ...candidates) => {
      for (const cand of candidates) {
        for (const [k, v] of Object.entries(row)) {
          if (k.trim().toLowerCase() === cand.toLowerCase()) return v;
        }
      }
      return "";
    };

    // Pre-fetch all existing mobile numbers and non-empty emails from DB
    const { data: existingDbRecords } = await supabase
      .from("student_onboarding")
      .select("mobile_number, email");

    const dbMobileSet = new Set((existingDbRecords || []).map((r) => r.mobile_number));
    const dbEmailSet = new Set(
      (existingDbRecords || [])
        .map((r) => (r.email || "").toLowerCase().trim())
        .filter(Boolean)
    );

    const inSheetMobiles = new Set();
    const inSheetEmails = new Set();

    const validRecords = [];
    const invalidRecords = [];

    rawRows.forEach((row, index) => {
      const rowNum = index + 2; // Row number in sheet (header is row 1)
      const rawName = getKey(row, "Student Name", "Name", "student_name", "Student");
      const rawMobile = getKey(row, "Mobile Number", "Mobile", "Phone", "mobile_number", "Contact Number");
      const rawEmail = hasEmailCol
        ? getKey(row, "Email Address (Optional)", "Email Address", "Email", "email", "Email ID")
        : "";
      const rawDate = getKey(row, "Admission Date", "Admission", "Date", "admission_date", "Date of Admission");

      const errors = [];

      // 1. Validate Student Name
      const student_name = String(rawName).trim();
      if (!student_name) {
        errors.push("Missing student name");
      }

      // 2. Validate Mobile Number
      const mobile_number = normalizeMobile(rawMobile);
      if (!mobile_number) {
        errors.push("Missing mobile number");
      } else if (!isValidIndianMobile(mobile_number)) {
        errors.push("Invalid mobile number (must be 10 digits starting with 6-9)");
      } else if (inSheetMobiles.has(mobile_number)) {
        errors.push(`Duplicate mobile number within file (${mobile_number})`);
      } else if (dbMobileSet.has(mobile_number)) {
        errors.push(`Mobile number already exists in database (${mobile_number})`);
      }

      // 3. Validate Email (OPTIONAL)
      const emailVal = String(rawEmail || "").trim().toLowerCase();
      let finalEmail = null;
      if (emailVal) {
        if (!isValidEmail(emailVal)) {
          errors.push("Invalid email address format");
        } else if (inSheetEmails.has(emailVal)) {
          errors.push(`Duplicate email address within file (${emailVal})`);
        } else if (dbEmailSet.has(emailVal)) {
          errors.push(`Email address already exists in database (${emailVal})`);
        } else {
          finalEmail = emailVal;
        }
      }

      // 4. Validate Admission Date
      const admission_date = normalizeDate(rawDate);
      if (!rawDate) {
        errors.push("Missing admission date");
      } else if (!admission_date) {
        errors.push(`Invalid date format "${rawDate}" (expected YYYY-MM-DD or DD/MM/YYYY)`);
      }

      if (errors.length === 0) {
        inSheetMobiles.add(mobile_number);
        if (finalEmail) {
          inSheetEmails.add(finalEmail);
        }
        validRecords.push({
          rowNum,
          student_name,
          mobile_number,
          email: finalEmail, // null if empty
          admission_date,
        });
      } else {
        invalidRecords.push({
          rowNum,
          student_name: student_name || "N/A",
          mobile_number: rawMobile || "N/A",
          email: rawEmail || "N/A",
          admission_date: rawDate || "N/A",
          reason: errors.join("; "),
        });
      }
    });

    return res.json({
      success: true,
      totalRows: rawRows.length,
      validCount: validRecords.length,
      invalidCount: invalidRecords.length,
      validRecords,
      invalidRecords,
    });
  } catch (error) {
    console.error("Error validating student sheet:", error);
    res.status(500).json({
      success: false,
      message: "Failed to parse and validate spreadsheet.",
      error: error.message,
    });
  }
};

/**
 * 7. POST /api/student-onboarding/bulk-import
 * Imports the validated records into the database with duplicate prevention.
 * Email is optional (persists as null if empty).
 */
export const bulkImportStudents = async (req, res) => {
  try {
    const { students } = req.body || {};

    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No student records provided for import.",
      });
    }

    // Re-verify against database in real-time
    const { data: existingRecords } = await supabase
      .from("student_onboarding")
      .select("mobile_number, email");

    const existingMobiles = new Set((existingRecords || []).map((r) => r.mobile_number));
    const existingEmails = new Set(
      (existingRecords || [])
        .map((r) => (r.email || "").toLowerCase().trim())
        .filter(Boolean)
    );

    const toInsert = [];
    const skippedRecords = [];
    const seenMobiles = new Set();
    const seenEmails = new Set();

    students.forEach((s) => {
      const mobile = normalizeMobile(s.mobile_number);
      const email = s.email && String(s.email).trim() ? String(s.email).trim().toLowerCase() : null;
      const name = String(s.student_name || "").trim();
      const date = normalizeDate(s.admission_date);

      if (!name || !isValidIndianMobile(mobile) || !date || (email && !isValidEmail(email))) {
        skippedRecords.push({
          ...s,
          reason: "Invalid record data detected during import",
        });
        return;
      }

      if (existingMobiles.has(mobile) || seenMobiles.has(mobile)) {
        skippedRecords.push({
          ...s,
          reason: `Mobile number already registered (${mobile})`,
        });
        return;
      }

      if (email && (existingEmails.has(email) || seenEmails.has(email))) {
        skippedRecords.push({
          ...s,
          reason: `Email already registered (${email})`,
        });
        return;
      }

      seenMobiles.add(mobile);
      if (email) {
        seenEmails.add(email);
      }

      toInsert.push({
        student_name: name,
        mobile_number: mobile,
        email, // null if not provided
        admission_date: date,
      });
    });

    if (toInsert.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No new valid records to import. All provided records are either invalid or duplicates.",
        importedCount: 0,
        skippedCount: skippedRecords.length,
        skippedRecords,
      });
    }

    // Attempt batch insert
    let insertResult = await supabase
      .from("student_onboarding")
      .insert(toInsert)
      .select();

    // Fallback if student_id column needs explicit values
    if (insertResult.error && insertResult.error.message?.includes("student_id")) {
      const withGeneratedIds = toInsert.map((item, idx) => ({
        ...item,
        student_id: `ASP-${Math.floor(10000 + Math.random() * 90000)}-${idx + 1}`,
      }));
      insertResult = await supabase
        .from("student_onboarding")
        .insert(withGeneratedIds)
        .select();
    }

    if (insertResult.error) {
      throw insertResult.error;
    }

    return res.status(201).json({
      success: true,
      message: `Successfully imported ${toInsert.length} student(s).`,
      importedCount: toInsert.length,
      skippedCount: skippedRecords.length,
      skippedRecords,
      data: insertResult.data,
    });
  } catch (error) {
    console.error("Error during bulk import:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to perform bulk import.",
      error: error.message,
    });
  }
};
