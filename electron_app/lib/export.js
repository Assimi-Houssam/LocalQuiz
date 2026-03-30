const path = require("path");
const { app } = require("electron");
const ExcelJS = require("exceljs");


async function exportSessionUsingTemplate({
  participants,
  outputPath,
  sessionName,
  sessionId,
  templatePath,
  sheetName = "Results",
  startRow = 8,
  styleSourceRow = 10,
  fixedCells = {
    B2: "Session:",
    C2: "",
    F2: new Date(),
  },
  columnsMap = [
    { key: "name", col: "A" },
    { key: "cin", col: "B" },
    { key: "motif", col: "C" },
    { key: "company", col: "D" },
    { key: "lsgr1", col: "E" },
    { key: "lsgr2", col: "F" },
    { key: "lsgr3", col: "G" },
    { key: "lsgr4", col: "H" },
    { key: "lsgr5", col: "I" },
    { key: "lsgr6", col: "J" },
    { key: "lsgr7", col: "K" },
    { key: "lsgr8", col: "L" },
    { key: "lsgr9", col: "M" },
    { key: "lsgr10", col: "N" },
    { key: "qcm1", col: "O" },
    { key: "qcm2", col: "P" },
    { key: "qcm3", col: "Q" },
    { key: "qcm4", col: "R" },
    { key: "qcm5", col: "S" },
    { key: "qcm6", col: "T" },
    { key: "qcm7", col: "U" },
    { key: "qcm8", col: "V" },
    { key: "qcm9", col: "W" },
    { key: "qcm10", col: "X" },
  ],
}) {
  if (!outputPath) throw new Error("Output path is required");

  const sourceTemplate = templatePath || getDefaultTemplatePath();

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(sourceTemplate);

  const ws =  wb.worksheets[0];
  if (!ws) throw new Error("No worksheet found in template");

  const rows = normalizeRows(participants);

  ws.getCell("C2").value = sessionName || sessionId || "Unknown Session";

  for (const [addr, value] of Object.entries(fixedCells)) {
    ws.getCell(addr).value = value;
  }

  for (let i = 0; i < rows.length; i++) {
    const rowIndex = startRow + i;
    const rowData = rows[i];

    for (const map of columnsMap) {
      const target = ws.getCell(map.col + rowIndex);
      const source = ws.getCell(map.col + styleSourceRow);

      copyCellStyle(source, target);
      target.value = rowData[map.key] ?? "";
    }
  }

  await wb.xlsx.writeFile(outputPath);

  return {
    success: true,
    outputPath,
    count: rows.length,
  };
}

module.exports = {
  exportSessionUsingTemplate,
};