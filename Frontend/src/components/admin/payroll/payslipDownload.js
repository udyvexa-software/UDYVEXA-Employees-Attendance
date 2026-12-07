import html2pdf from "html2pdf.js";

export const formatDoj = (doj) => {
  if (!doj) return "—";
  const d = new Date(doj);
  return isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
};

export const formatINR = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

export const formatMonthLabel = (monthStr) => {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(String(monthStr))) return monthStr || "—";
  const [year, month] = String(monthStr).split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, 1));
  return d.toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

export const formatFullMonthLabel = (monthStr) => {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(String(monthStr))) return monthStr || "N/A";
  const [year, month] = String(monthStr).split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, 1));
  return d.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const twoDigitsToWords = (n) => {
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const unit = n % 10;
  return unit ? `${TENS[ten]}-${ONES[unit]}` : TENS[ten];
};

const threeDigitsToWords = (n) => {
  const hundred = Math.floor(n / 100);
  const rem = n % 100;
  const parts = [];
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(" ");
};

export const numberToIndianWords = (amount) => {
  const clean = Math.max(0, Math.round(Number(amount) || 0));
  if (clean === 0) return "Indian Rupees Zero Only";

  const crore = Math.floor(clean / 10000000);
  const lakh = Math.floor((clean % 10000000) / 100000);
  const thousand = Math.floor((clean % 100000) / 1000);
  const rest = clean % 1000;

  const parts = [];
  if (crore > 0) parts.push(`${twoDigitsToWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rest > 0) parts.push(threeDigitsToWords(rest));

  return `Indian Rupees ${parts.join(" ")} Only`;
};

export const UDYVEXA_COMPANY_DETAILS = {
  name: "UDYVEXA Software & Digital Technologies Pvt. Ltd.",
  cin: "CIN: U62011TS2026PTC225950",
  address1: "#156, 5th Floor, Western Aqua,",
  address2: "Hi - Tech City, Kondapur, Hyderabad,",
  address3: "Telangana - 500084.",
};

export const buildPayslipTemplateData = (payslip) => {
  const member = payslip?.payrollMemberId || {};
  return {
    company: { ...UDYVEXA_COMPANY_DETAILS },
    month: payslip?.month,
    employee: {
      name: member?.adminId?.name || member?.name || "Employee",
      code: member?.employeeCode,
      pan: member?.pan,
      uan: member?.uan,
      doj: formatDoj(member?.doj),
      gender: member?.gender,
      bank: member?.bank,
      account: member?.accountNumber,
      totalDays: payslip?.totalDays,
      payableDays: payslip?.payableDays,
    },
    earnings: payslip?.earnings || [],
    deductions: payslip?.deductions || [],
    summary: {
      gross: payslip?.summary?.gross ?? 0,
      deductions: payslip?.summary?.totalDeductions ?? 0,
      net: payslip?.summary?.net ?? 0,
    },
  };
};

export const downloadPayslipPdf = async (elementId, fileName) => {
  const source = document.getElementById(elementId);
  if (!source) return;

  // Create isolated wrapper
  const wrapper = document.createElement("div");
  wrapper.style.position = "fixed";
  wrapper.style.left = "-9999px";
  wrapper.style.top = "0";
  wrapper.style.width = "210mm";
  wrapper.style.background = "#ffffff";

  const clone = source.cloneNode(true);
  wrapper.appendChild(clone);
  document.body.appendChild(wrapper);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const images = Array.from(wrapper.querySelectorAll("img"));
    await Promise.all(
      images.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((res) => {
          img.onload = res;
          img.onerror = res;
        });
      })
    );

    await html2pdf()
      .set({
        filename: fileName,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: "#ffffff",
          logging: false,
          imageTimeout: 15000,
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
        },
        pagebreak: { mode: ["css", "legacy"] },
      })
      .from(wrapper)
      .save();
  } finally {
    document.body.removeChild(wrapper);
  }
};
