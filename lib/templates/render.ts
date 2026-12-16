import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import catalog from "@/content/templates/catalog.json";

export interface TemplateMeta {
  id: string;
  title: string;
  format: "xlsx" | "pdf";
  blurb: string;
}

export const TEMPLATES = catalog as TemplateMeta[];

const BURGUNDY = "6E1D2B";
const IVORY = "FBF7F0";

export async function renderTemplate(id: string): Promise<{ body: Uint8Array; filename: string; contentType: string } | null> {
  const meta = TEMPLATES.find((item) => item.id === id);
  if (!meta) return null;
  if (meta.format === "xlsx") {
    const body = await workbookFor(meta);
    return {
      body,
      filename: `${meta.id}.xlsx`,
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    };
  }
  const body = await pdfFor(meta);
  return { body, filename: `${meta.id}.pdf`, contentType: "application/pdf" };
}

async function workbookFor(meta: TemplateMeta): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "The Financial Founder";
  const sheet = workbook.addWorksheet(meta.title.slice(0, 31));
  const headers = columnsFor(meta.id);
  sheet.addRow([meta.title]);
  sheet.addRow(["Sample for teaching. Replace every figure. Not a filed return and not a live invoice."]);
  sheet.addRow(headers);
  for (const row of sampleRows(meta.id, headers.length)) sheet.addRow(row);
  sheet.getRow(1).font = { bold: true, size: 16, color: { argb: `FF${IVORY}` } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: `FF${BURGUNDY}` } };
  sheet.getRow(3).font = { bold: true };
  sheet.columns.forEach((column) => {
    column.width = 22;
  });
  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}

function columnsFor(id: string): string[] {
  const map: Record<string, string[]> = {
    "chart-of-accounts": ["Code", "Name", "Type", "Notes"],
    "expense-tracker": ["Date", "Supplier", "Description", "Net AED", "VAT AED", "Recoverable?"],
    "petty-cash": ["Date", "Voucher", "Details", "In AED", "Out AED", "Balance AED"],
    "bank-reconciliation": ["Item", "Statement AED", "Books AED", "Difference explained"],
    "profit-and-loss": ["Line", "This month AED", "Year to date AED"],
    "balance-sheet": ["Line", "AED", "Current or non-current"],
    "cash-flow": ["Line", "Operating", "Investing", "Financing"],
    "vat-register": ["Date", "Party", "TRN", "Emirate", "Treatment", "Net AED", "VAT AED"],
    "vat-reconciliation": ["Line on the return", "Ledger AED", "Return AED", "Difference"],
    "ap-tracker": ["Supplier", "Invoice", "Date", "Due", "Net AED", "Paid?"],
    "ar-tracker": ["Customer", "Invoice", "Date", "Due", "Gross AED", "Collected?"],
    "management-report": ["Section", "Figure", "Comment"],
    "annual-budget": ["Line", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  };
  return map[id] ?? ["Item", "Amount AED", "Note"];
}

function sampleRows(id: string, width: number): (string | number)[][] {
  if (id === "chart-of-accounts") {
    return [
      ["1000", "Bank account — AED", "Asset", "Reconcile monthly"],
      ["1200", "Input VAT", "Asset", "Recoverable only"],
      ["2100", "Output VAT", "Liability", "Not revenue"],
      ["3000", "Share capital", "Equity", "Not revenue"],
      ["4000", "Sales — standard-rated", "Income", "Net of VAT"],
    ];
  }
  if (id === "bank-reconciliation") {
    return [
      ["Balance", 150000, 148500, ""],
      ["Bank charges not in books", "", 400, "Debit bank charges"],
      ["Receipt in transit", 1100, "", "Arrives next day"],
    ];
  }
  if (id === "profit-and-loss") {
    return [
      ["Revenue excluding VAT", 100000, 800000],
      ["Cost of goods sold", 40000, 320000],
      ["Gross profit", 60000, 480000],
      ["Rent", 15000, 120000],
      ["Net profit", 20000, 160000],
    ];
  }
  if (id === "balance-sheet") {
    return [
      ["Cash", 80000, "Current"],
      ["Equipment", 36000, "Non-current"],
      ["Output VAT", 5000, "Current"],
      ["Share capital", 100000, "Equity"],
      ["Tie-out check", "Assets must equal liabilities + equity", ""],
    ];
  }
  const filler = ["Sample", 1000, "Replace"];
  return [filler.slice(0, width), ["", "", "Add your own rows"].slice(0, width)];
}

async function pdfFor(meta: TemplateMeta): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  page.drawRectangle({ x: 0, y: 780, width: 595, height: 62, color: rgb(0.43, 0.11, 0.17) });
  page.drawText(meta.title.toUpperCase(), { x: 40, y: 804, size: 18, font: bold, color: rgb(0.98, 0.96, 0.93) });
  page.drawText("SAMPLE — The Financial Founder — not a live document", {
    x: 40,
    y: 786,
    size: 9,
    font,
    color: rgb(0.91, 0.82, 0.62),
  });
  const lines = pdfLines(meta.id);
  let y = 750;
  for (const line of lines) {
    const used = line.heading ? bold : font;
    const size = line.heading ? 12 : 10;
    page.drawText(line.text, { x: 40, y, size, font: used, color: rgb(0.12, 0.1, 0.09) });
    y -= line.heading ? 22 : 16;
  }
  page.drawText("Educational sample. Check the current FTA and MOHRE rules before you rely on a field.", {
    x: 40,
    y: 40,
    size: 8,
    font,
    color: rgb(0.35, 0.3, 0.27),
  });
  return pdf.save();
}

function pdfLines(id: string): { text: string; heading?: boolean }[] {
  if (id === "tax-invoice") {
    return [
      { text: "Supplier: Lumen & Co Events LLC (fictional)", heading: true },
      { text: "Address: Classroom address, Dubai, UAE" },
      { text: "TRN: 100999999900003  — sample only, not a real TRN" },
      { text: "Customer: Harbour Client LLC, Dubai" },
      { text: "Customer TRN: 100888888800003  — sample only" },
      { text: "Invoice number: SAMPLE-1042    Date: 14 Dec 2026" },
      { text: "Description: Corporate dinner production" },
      { text: "Quantity 1    Unit price AED 200,000    VAT 5%    VAT AED 10,000" },
      { text: "Gross payable AED 210,000" },
      { text: "Why these fields exist", heading: true },
      { text: "The words Tax Invoice, both TRNs, a unique number, the date," },
      { text: "a description, quantity, unit price, rate, and dirham totals" },
      { text: "are the full-invoice particulars in the VAT Executive Regulation." },
    ];
  }
  if (id === "commercial-invoice") {
    return [
      { text: "Seller: Creek & Dhow Import Export LLC (fictional)", heading: true },
      { text: "Buyer: Overseas Buyer, for customs presentation" },
      { text: "Goods: 200 units    Value: AED 80,000    Incoterm: CIF (contract term)" },
      { text: "This is the trade bill. Pair it with the packing list and declaration." },
    ];
  }
  if (id === "quotation") {
    return [
      { text: "Quote Q-18, valid 14 days", heading: true },
      { text: "Work: one-day workshop" },
      { text: "Net AED 20,000" },
      { text: "VAT 5% AED 1,000" },
      { text: "Gross AED 21,000" },
      { text: "This quote is not a tax invoice and not revenue." },
    ];
  }
  if (id === "purchase-order") {
    return [
      { text: "Purchase order PO-77", heading: true },
      { text: "Supplier: Stage Right LLC" },
      { text: "Description: lighting hire    Net AED 12,000 plus VAT" },
      { text: "Do not pay a bill that does not match this order and the delivery." },
    ];
  }
  const checks: Record<string, string[]> = {
    "audit-checklist": ["Trial balance that balances", "Bank reconciliations for every month", "Fixed asset register", "Related-party list", "VAT returns and the ledger", "Payroll and gratuity workings", "Confirm whether an audit is required — threshold not quoted here"],
    "month-end-checklist": ["Sales invoices posted", "Supplier bills posted", "Accruals and prepayments", "Depreciation", "Stock", "Bank reconciliation with no unnamed difference", "VAT control agrees", "One-page note for the director"],
    "approval-matrix": ["Under AED 5,000: budget holder", "AED 5,000 to 25,000: budget holder and finance", "Above AED 25,000: director as well", "New supplier bank account: call-back before anyone approves", "These limits are a classroom policy, not a law"],
    "ct-checklist": ["Financial statements for the year", "Profit-to-taxable-income bridge", "Small Business Relief test, including prior years", "Related-party note", "Interest limitation considered", "Free-zone status tested, not assumed", "Nine-month deadline diarised"],
  };
  return [{ text: "Checklist", heading: true }, ...(checks[id] ?? ["Replace this sample."]).map((text) => ({ text }))];
}

export async function renderCertificate(input: { name: string; moduleTitle: string }): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  page.drawRectangle({ x: 24, y: 24, width: 794, height: 547, borderColor: rgb(0.43, 0.11, 0.17), borderWidth: 2 });
  page.drawText("UAE BUSINESS ACCOUNTING ACADEMY", { x: 70, y: 470, size: 14, font, color: rgb(0.55, 0.42, 0.2) });
  page.drawText("Record of completion", { x: 70, y: 420, size: 32, font: bold, color: rgb(0.43, 0.11, 0.17) });
  page.drawText(input.name || "Learner", { x: 70, y: 360, size: 22, font: bold });
  page.drawText(input.moduleTitle, { x: 70, y: 320, size: 16, font });
  page.drawText("This certificate is not accredited by any government, university or professional body.", { x: 70, y: 250, size: 12, font });
  page.drawText("It records quizzes stored in the learner's own browser. It is not a licence to give tax advice.", { x: 70, y: 230, size: 12, font });
  page.drawText(`Issued ${new Date().toISOString().slice(0, 10)} as an educational record only.`, { x: 70, y: 180, size: 11, font });
  return pdf.save();
}
