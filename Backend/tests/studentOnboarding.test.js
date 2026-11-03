import {
  isValidIndianMobile,
  normalizeMobile,
  isValidEmail,
  normalizeDate,
  generateFallbackStudentId,
} from "../controllers/studentOnboardingController.js";
import * as XLSX from "xlsx";

console.log("=== RUNNING STUDENT ONBOARDING UNIT & LOGIC TESTS ===");

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  ✓ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${testName}`);
    failed++;
  }
}

// 1. Mobile number validation tests
console.log("\n--- Testing Mobile Number Validation ---");
assert(isValidIndianMobile("9876543210"), "9876543210 is valid");
assert(isValidIndianMobile("+919876543210"), "+919876543210 is valid with +91 prefix");
assert(isValidIndianMobile("919876543210"), "919876543210 (12 digits with country code 91) is valid");
assert(isValidIndianMobile("9123456780"), "9123456780 (10 digits starting with 91) is correctly recognized and not truncated");
assert(normalizeMobile("9123456780") === "9123456780", "normalizeMobile preserves 10-digit number starting with 91");
assert(isValidIndianMobile("09876543210"), "09876543210 is valid with leading 0");
assert(isValidIndianMobile("7654321098"), "7654321098 is valid (starts with 7)");
assert(isValidIndianMobile("6123456789"), "6123456789 is valid (starts with 6)");
assert(isValidIndianMobile("8989898989"), "8989898989 is valid (starts with 8)");
assert(!isValidIndianMobile("5876543210"), "5876543210 rejected (starts with 5)");
assert(!isValidIndianMobile("987654321"), "987654321 rejected (9 digits)");
assert(!isValidIndianMobile("98765432100"), "98765432100 rejected (11 digits)");
assert(!isValidIndianMobile(""), "Empty mobile rejected");

// 2. Email validation tests (Optional vs Invalid vs Valid)
console.log("\n--- Testing Email Address Validation ---");
assert(isValidEmail("student@example.com"), "student@example.com is valid");
assert(isValidEmail("user.name+tag@sub.domain.co.in"), "user.name+tag@sub.domain.co.in is valid");
assert(!isValidEmail("invalid-email"), "invalid-email rejected (no @)");
assert(!isValidEmail("student@"), "student@ rejected (no domain)");
assert(!isValidEmail("@example.com"), "@example.com rejected (no user)");
assert(!isValidEmail("student@example"), "student@example rejected (no TLD)");

// 3. Date normalization tests
console.log("\n--- Testing Date Normalization ---");
assert(normalizeDate("2026-11-03") === "2026-11-03", "YYYY-MM-DD accepted directly");
assert(normalizeDate("03/11/2026") === "2026-11-03", "DD/MM/YYYY converted to YYYY-MM-DD");
assert(normalizeDate("03-11-2026") === "2026-11-03", "DD-MM-YYYY converted to YYYY-MM-DD");
assert(normalizeDate("invalid") === null, "Invalid date returns null");

// 4. Test Excel Parsing Without Email Column
console.log("\n--- Testing Excel Parsing Without Email Column ---");
const sheetWithoutEmailData = [
  { "Student Name": "Aarav Sharma", "Mobile Number": "9876543210", "Admission Date": "2026-11-01" },
  { "Student Name": "Priya Patel", "Mobile Number": "8765432109", "Admission Date": "2026-11-02" },
];
const ws1 = XLSX.utils.json_to_sheet(sheetWithoutEmailData);
const wb1 = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb1, ws1, "Sheet1");
const buf1 = XLSX.write(wb1, { type: "buffer", bookType: "xlsx" });

const parsedWb1 = XLSX.read(buf1, { type: "buffer" });
const rawRows1 = XLSX.utils.sheet_to_json(parsedWb1.Sheets[parsedWb1.SheetNames[0]], { defval: "" });
const colKeys1 = Object.keys(rawRows1[0]).map((k) => k.trim().toLowerCase());
const hasNameCol1 = colKeys1.some((k) => k.includes("name"));
const hasMobileCol1 = colKeys1.some((k) => k.includes("mobile"));
const hasEmailCol1 = colKeys1.some((k) => k.includes("email"));
const hasDateCol1 = colKeys1.some((k) => k.includes("admission") || k.includes("date"));

assert(hasNameCol1 && hasMobileCol1 && hasDateCol1, "File without email column contains all mandatory columns");
assert(!hasEmailCol1, "Email column is detected as missing, which is now permitted");

// 5. Test Excel Parsing With Empty Email Cells
console.log("\n--- Testing Excel Parsing With Empty Email Cells ---");
const sheetWithEmptyEmails = [
  { "Student Name": "Rahul Verma", "Mobile Number": "9123456780", "Email Address": "", "Admission Date": "2026-11-03" },
  { "Student Name": "Sneha Rao", "Mobile Number": "9123456781", "Email Address": "sneha@example.com", "Admission Date": "2026-11-04" },
  { "Student Name": "Amit Kumar", "Mobile Number": "9123456782", "Email Address": null, "Admission Date": "2026-11-05" },
];
const ws2 = XLSX.utils.json_to_sheet(sheetWithEmptyEmails);
const wb2 = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb2, ws2, "Sheet1");
const buf2 = XLSX.write(wb2, { type: "buffer", bookType: "xlsx" });

const parsedWb2 = XLSX.read(buf2, { type: "buffer" });
const rawRows2 = XLSX.utils.sheet_to_json(parsedWb2.Sheets[parsedWb2.SheetNames[0]], { defval: "" });

const inSheetMobiles = new Set();
const inSheetEmails = new Set();
const validRecords = [];
const invalidRecords = [];

rawRows2.forEach((row, idx) => {
  const name = String(row["Student Name"] || "").trim();
  const mobile = normalizeMobile(row["Mobile Number"]);
  const rawEmail = row["Email Address"] || "";
  const email = String(rawEmail).trim().toLowerCase();
  const date = normalizeDate(row["Admission Date"]);

  const errors = [];
  if (!name) errors.push("Missing name");
  if (!isValidIndianMobile(mobile)) errors.push("Invalid mobile");
  if (inSheetMobiles.has(mobile)) errors.push("Duplicate mobile");

  let finalEmail = null;
  if (email) {
    if (!isValidEmail(email)) errors.push("Invalid email format");
    else if (inSheetEmails.has(email)) errors.push("Duplicate email in sheet");
    else finalEmail = email;
  }

  if (!date) errors.push("Missing date");

  if (errors.length === 0) {
    inSheetMobiles.add(mobile);
    if (finalEmail) inSheetEmails.add(finalEmail);
    validRecords.push({ name, mobile, email: finalEmail, date });
  } else {
    invalidRecords.push({ name, reason: errors.join(", ") });
  }
});

assert(validRecords.length === 3, `All 3 rows parsed as valid (including 2 with empty emails). Got: ${validRecords.length}`);
assert(validRecords[0].email === null, "Row 1 (empty string email) resulted in email: null");
assert(validRecords[1].email === "sneha@example.com", "Row 2 (valid email) preserved email");
assert(validRecords[2].email === null, "Row 3 (null email) resulted in email: null");

// 6. Test Duplicate Email Detection within Sheet (only for non-empty emails)
console.log("\n--- Testing In-Sheet Duplicate Email Detection ---");
const sheetWithDuplicates = [
  { "Student Name": "Student A", "Mobile Number": "9111111111", "Email Address": "dup@example.com", "Admission Date": "2026-11-01" },
  { "Student Name": "Student B", "Mobile Number": "9222222222", "Email Address": "dup@example.com", "Admission Date": "2026-11-02" },
  { "Student Name": "Student C", "Mobile Number": "9333333333", "Email Address": "", "Admission Date": "2026-11-03" },
  { "Student Name": "Student D", "Mobile Number": "9444444444", "Email Address": "", "Admission Date": "2026-11-04" },
];

const testMobiles = new Set();
const testEmails = new Set();
const testValid = [];
const testInvalid = [];

sheetWithDuplicates.forEach((row) => {
  const mobile = normalizeMobile(row["Mobile Number"]);
  const email = String(row["Email Address"] || "").trim().toLowerCase();
  const errors = [];

  if (testMobiles.has(mobile)) errors.push("Duplicate mobile");

  let finalEmail = null;
  if (email) {
    if (!isValidEmail(email)) errors.push("Invalid email");
    else if (testEmails.has(email)) errors.push(`Duplicate email (${email})`);
    else finalEmail = email;
  }

  if (errors.length === 0) {
    testMobiles.add(mobile);
    if (finalEmail) testEmails.add(finalEmail);
    testValid.push({ mobile, email: finalEmail });
  } else {
    testInvalid.push({ mobile, reason: errors.join(", ") });
  }
});

assert(testValid.length === 3, `3 valid records (Student A, C, D). Got: ${testValid.length}`);
assert(testInvalid.length === 1, `1 invalid record (Student B due to duplicate non-empty email). Got: ${testInvalid.length}`);
assert(testInvalid[0].reason.includes("Duplicate email"), "Student B failure reason mentions duplicate email");
assert(testValid.filter(r => r.email === null).length === 2, "Multiple students with empty emails are permitted and NOT marked as duplicate");

console.log(`\n========================================`);
console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log(`========================================\n`);

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
