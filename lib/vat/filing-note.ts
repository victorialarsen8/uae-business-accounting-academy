/**
 * Plain-English names for the lines on VAT 201.
 * Box numbers are confirmed from the FTA VAT Returns User Guide
 * (English, 15 August 2021) on tax.gov.ae. The live EmaraTax form wins
 * if the screen has changed since that guide.
 */
export const VAT_201_GUIDE = {
  title: "FTA VAT Returns User Guide",
  dated: "15 August 2021",
  url: "https://tax.gov.ae/DataFolder/Files/Pdf/VAT%20Returns%20User%20GuideEnglishV40%2015%2008%202021%20SEP2021.pdf",
} as const;

export type Vat201Line = {
  label: string;
  box: string;
  /** Extra filing detail. Stays inside this mapping. */
  detail?: string;
  status: "verified" | "to be verified";
};

export const VAT_201_LINES: Vat201Line[] = [
  {
    label: "Sales in Dubai (5% VAT)",
    box: "1",
    detail: "Box 1 is standard-rated supplies, split by emirate. The amount is the net, and the VAT sits beside it.",
    status: "verified",
  },
  {
    label: "Sales in Ras Al Khaimah (5% VAT)",
    box: "1",
    detail: "The same box, on the Ras Al Khaimah line.",
    status: "verified",
  },
  {
    label: "Sales in any other emirate (5% VAT)",
    box: "1",
    detail: "Abu Dhabi, Sharjah, Ajman, Umm Al Quwain and Fujairah each have their own line in the same box.",
    status: "verified",
  },
  { label: "Tourist refunds", box: "2", status: "verified" },
  {
    label: "VAT due on imported services (reverse charge)",
    box: "3",
    detail: "Reverse-charge supplies. In most cases this is services bought from abroad. Goods declared to customs are not this line.",
    status: "verified",
  },
  { label: "Zero-rated sales", box: "4", status: "verified" },
  { label: "Exempt sales", box: "5", status: "verified" },
  { label: "Goods imported through customs", box: "6", status: "verified" },
  { label: "Adjustments to goods imported through customs", box: "7", status: "verified" },
  { label: "Totals of the sales side", box: "8", detail: "The form calculates this.", status: "verified" },
  { label: "VAT on business expenses you can claim back", box: "9", status: "verified" },
  {
    label: "Reverse-charge VAT claimed back",
    box: "10",
    detail: "Cannot exceed the VAT you declared on the reverse charge and on imports.",
    status: "verified",
  },
  { label: "Totals of the expenses side", box: "11", detail: "The form calculates this from the two lines above.", status: "verified" },
  { label: "Total VAT due for the period", box: "12", status: "verified" },
  { label: "Total VAT you can claim back for the period", box: "13", status: "verified" },
  {
    label: "Net VAT payable",
    box: "14",
    detail: "Total VAT due minus the VAT you can claim back. If the second figure is larger, this is a refund position.",
    status: "verified",
  },
  { label: "Ask for a refund of any excess", box: "15", detail: "A yes or no, not an amount.", status: "verified" },
];
