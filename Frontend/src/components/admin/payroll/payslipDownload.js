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

export const buildPayslipTemplateData = (payslip) => {
  const member = payslip?.payrollMemberId || {};
  return {
    company: {
      name: "UDYVEXA",
      address1: "HITECH CITY, Kondapur",
      address2: "Hyderabad, India",
    },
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
