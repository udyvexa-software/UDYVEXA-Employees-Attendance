// /utils/excelExportHelper.js
import ExcelJS from "exceljs";

export const generateExcel = async (sheetName, headers, data) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);

  if (!data || data.length === 0) {
    sheet.addRow(["No data available"]);
    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;
  }

  // Set columns from headers

  sheet.columns = headers.map((header) => ({
    header: header.toUpperCase(),
    key: header,
    width: 20,
  }));

  // Add data rows

  data.forEach((record) => {
    sheet.addRow(record);
  });

  // Auto width for columns

  sheet.columns.forEach((column) => {
    let maxLength = 0;

    column.eachCell({ includeEmpty: true }, (cell) => {
      let cellLength = cell.value ? cell.value.toString().length : 0;

      if (cellLength > maxLength) {
        maxLength = cellLength;
      }
    });

    column.width = maxLength < 15 ? 15 : maxLength + 5;
  });

  // Apply color formatting

  data.forEach((record, index) => {
    const status = record.status?.toLowerCase?.() || "";

    let color;

    if (status.includes("accepted") || status.includes("present"))
      color = "C6EFCE"; // green
    else if (status.includes("rejected") || status.includes("leave"))
      color = "FFC7CE"; // red
    else if (status.includes("placed")) color = "BDD7EE"; // blue
    else color = "FFFFFF"; // white

    const row = sheet.getRow(index + 2);

    row.eachCell((cell) => {
      cell.fill = {
        type: "pattern",

        pattern: "solid",

        fgColor: { argb: color },
      };

      cell.border = {
        top: { style: "thin" },

        left: { style: "thin" },

        bottom: { style: "thin" },

        right: { style: "thin" },
      };
    });
  });

  return workbook.xlsx.writeBuffer();
};
