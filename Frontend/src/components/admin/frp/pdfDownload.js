import html2pdf from "html2pdf.js";

/**
 * Generic PDF downloader
 */
const downloadPdf = async (elementId, fileName) => {
  const element = document.getElementById(elementId);

  if (!element) {
    console.error("PDF element not found:", elementId);
    return;
  }

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const images = Array.from(element.querySelectorAll("img"));
  await Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise((res) => {
        img.onload = res;
        img.onerror = res;
      });
    })
  );

  const options = {
    margin: [10, 10, 10, 10],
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
  };

  await html2pdf().set(options).from(element).save();
};

/**
 * Admission PDF
 */
export const downloadAdmissionPdf = () => {
  downloadPdf("admission-pdf", "Admission_Letter.pdf");
};

/**
 * Credit Note PDF
 */
export const downloadCreditNotePdf = () => {
  downloadPdf("creditnote-pdf", "Credit_Note.pdf");
};
