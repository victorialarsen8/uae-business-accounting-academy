export interface MissionDoc {
  id: string;
  title: string;
  from: string;
  text: string;
  amountLabel: string;
  choices: { id: string; label: string }[];
  answer: string;
  why: string;
  trap?: boolean;
}

export interface MissionBankLine {
  id: string;
  text: string;
  inBooks: boolean;
  why: string;
}

export interface Mission {
  id: string;
  title: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  companyName: string;
  place: string;
  period: string;
  brief: string;
  documents: MissionDoc[];
  bank: MissionBankLine[];
  vat: { outputAed: number; inputAed: number };
  statements: { profitAed: number; assetsAed: number; liabilitiesAed: number; equityAed: number; note: string };
}

const classify = [
  { id: "revenue-vat", label: "Revenue, plus output VAT" },
  { id: "expense-vat", label: "Expense or stock, plus recoverable input VAT" },
  { id: "expense-gross", label: "Full amount as cost, no input VAT" },
  { id: "capital", label: "Share capital, not income" },
  { id: "shareholder", label: "Owed by the shareholder, not a cost" },
  { id: "zero-rated", label: "Revenue with no VAT, only if the export conditions hold" },
  { id: "eliminate", label: "Record it in the company, then eliminate it in the group view" },
];

export const MISSIONS: Mission[] = [
  {
    id: "qasr-opening",
    title: "Opening month at the advisory firm",
    difficulty: "beginner",
    companyName: "Qasr Advisory LLC",
    place: "Dubai mainland",
    period: "March",
    brief: "Hajar has just funded the company. Four documents and a short bank list. Classroom figures, using the 5% VAT rate from the fact cards.",
    documents: [
      {
        id: "capital",
        title: "Bank advice",
        from: "The company bank",
        text: "Hajar transfers AED 50,000 into the new company account and calls it capital.",
        amountLabel: "AED 50,000",
        choices: classify,
        answer: "capital",
        why: "Money paid in for the company is share capital, not revenue.",
      },
      {
        id: "rent",
        title: "Tax invoice, landlord",
        from: "The landlord, with a TRN",
        text: "Office rent AED 10,000 plus VAT of AED 500. It is paid from the company bank.",
        amountLabel: "AED 10,500",
        choices: classify,
        answer: "expense-vat",
        why: "The rent is a cost of AED 10,000. The AED 500 is recoverable input VAT because the invoice carries a TRN and the firm will make taxable supplies.",
      },
      {
        id: "fee",
        title: "Your fee invoice",
        from: "Qasr Advisory to a client",
        text: "You issue a tax invoice for AED 20,000 plus VAT of AED 1,000. The client has not paid.",
        amountLabel: "AED 21,000",
        choices: classify,
        answer: "revenue-vat",
        why: "The fee is revenue when you invoice it. The AED 1,000 is output VAT. The cash can wait.",
      },
      {
        id: "lunch",
        title: "Card receipt",
        from: "A cafe",
        text: "AED 80. The note says Hajar's lunch, no client.",
        amountLabel: "AED 80",
        choices: classify,
        answer: "shareholder",
        why: "A private lunch is not a company cost. The shareholder owes it back.",
        trap: true,
      },
      {
        id: "charge",
        title: "Bank charge",
        from: "The bank",
        text: "A monthly charge of AED 25, with no VAT on the advice.",
        amountLabel: "AED 25",
        choices: classify,
        answer: "expense-gross",
        why: "A bank charge with no VAT is an expense of AED 25.",
      },
    ],
    bank: [
      { id: "b-capital", text: "Incoming AED 50,000 from Hajar", inBooks: true, why: "The capital receipt is in the books." },
      { id: "b-rent", text: "Outgoing AED 10,500 to the landlord", inBooks: true, why: "The rent payment is in the books." },
      { id: "b-lunch", text: "Outgoing AED 80, cafe", inBooks: true, why: "The card payment is in the books, as owed by the shareholder." },
      { id: "b-charge", text: "Outgoing AED 25, bank charge", inBooks: true, why: "The charge is one of the documents." },
      { id: "b-mystery", text: "Outgoing AED 300, narration blank", inBooks: false, why: "Nothing in the file explains AED 300. Do not pretend it is already recorded." },
    ],
    vat: { outputAed: 1000, inputAed: 500 },
    statements: {
      profitAed: 9975,
      assetsAed: 60975,
      liabilitiesAed: 1000,
      equityAed: 59975,
      note: "Revenue AED 20,000, less rent AED 10,000 and the bank charge AED 25. The lunch is not a cost. Output VAT of AED 1,000 is the liability. Recoverable input VAT of AED 500 sits with the assets. Net VAT to pay is AED 500. Equity is the AED 50,000 capital plus the profit.",
    },
  },
  {
    id: "hajar-trading-month",
    title: "A trading month with two traps",
    difficulty: "intermediate",
    companyName: "Hajar General Trading LLC",
    place: "Dubai mainland",
    period: "April",
    brief: "A local sale, a proper purchase, a bill with no TRN, wages, and a personal flight. VAT is 5% where the document supports it.",
    documents: [
      {
        id: "sale",
        title: "Tax invoice to a customer",
        from: "Hajar General Trading",
        text: "Goods AED 100,000 plus VAT of AED 5,000. Unpaid at month end.",
        amountLabel: "AED 105,000",
        choices: classify,
        answer: "revenue-vat",
        why: "Standard-rated local sales. Output VAT is AED 5,000.",
      },
      {
        id: "stock",
        title: "Supplier tax invoice",
        from: "A registered wholesaler",
        text: "Stock AED 40,000 plus VAT of AED 2,000. The TRN is on the invoice. Paid. The goods are still in the warehouse.",
        amountLabel: "AED 42,000",
        choices: classify,
        answer: "expense-vat",
        why: "The net AED 40,000 is inventory, not this month's cost, because it is unsold. The AED 2,000 is recoverable input VAT.",
      },
      {
        id: "no-trn",
        title: "Bill with no TRN",
        from: "A local workshop",
        text: "Repairs AED 8,000 plus a line that says VAT AED 400. There is no TRN. Paid. The repair is used up.",
        amountLabel: "AED 8,400",
        choices: classify,
        answer: "expense-gross",
        why: "Without a valid tax invoice you do not recover the AED 400. The AED 8,400 is the cost.",
        trap: true,
      },
      {
        id: "wages",
        title: "Payroll",
        from: "The wage sheet",
        text: "Net wages AED 15,000 paid through the company bank account. This mission does not ask you to accrue gratuity.",
        amountLabel: "AED 15,000",
        choices: classify,
        answer: "expense-gross",
        why: "Wages are an expense. They are not a supply, so there is no VAT.",
      },
      {
        id: "flight",
        title: "Airline receipt",
        from: "The company card",
        text: "AED 2,000. The ticket is the owner's private travel.",
        amountLabel: "AED 2,000",
        choices: classify,
        answer: "shareholder",
        why: "Private travel is owed by the shareholder. It is not staff travel and it is not a bonus unless payroll actually runs it.",
        trap: true,
      },
    ],
    bank: [
      { id: "b-stock", text: "Outgoing AED 42,000 to the wholesaler", inBooks: true, why: "The stock purchase was paid and recorded." },
      { id: "b-repair", text: "Outgoing AED 8,400 to the workshop", inBooks: true, why: "The repair was paid and recorded, without input VAT." },
      { id: "b-wages", text: "Outgoing AED 15,000 wages", inBooks: true, why: "Payroll left the bank account." },
      { id: "b-flight", text: "Outgoing AED 2,000 airline", inBooks: true, why: "The card payment is recorded as owed by the shareholder." },
      { id: "b-customer", text: "Incoming AED 105,000 from the customer", inBooks: false, why: "The invoice is unpaid. That receipt is not on this month's real statement. If you tick it, you have invented cash." },
    ],
    vat: { outputAed: 5000, inputAed: 2000 },
    statements: {
      profitAed: 76600,
      assetsAed: 181600,
      liabilitiesAed: 5000,
      equityAed: 176600,
      note: "Revenue AED 100,000. Costs are the repair of AED 8,400 and wages of AED 15,000. Unsold stock of AED 40,000 stays an asset. The flight is not a cost. Input VAT does not include the bill with no TRN. Opening capital for this classroom month is AED 100,000. Output VAT is the liability. Net VAT to pay is AED 3,000.",
    },
  },
  {
    id: "lumen-quarter",
    title: "A group quarter, with a foreign invoice",
    difficulty: "advanced",
    companyName: "Lumen Trading LLC, owned by Lumen Holding LLC",
    place: "Dubai",
    period: "The second quarter",
    brief: "Trading's own books, plus one group question. The euro rate below is a classroom rate, not an official fixing. VAT is 5% only where the document supports it. The companies have not applied to be a VAT group or a corporate tax group.",
    documents: [
      {
        id: "local-sale",
        title: "Local tax invoice",
        from: "Lumen Trading",
        text: "A Dubai customer is billed AED 30,000 plus VAT of AED 1,500.",
        amountLabel: "AED 31,500",
        choices: classify,
        answer: "revenue-vat",
        why: "A local standard-rated sale. Output VAT AED 1,500.",
      },
      {
        id: "stock",
        title: "Wholesaler tax invoice",
        from: "A registrant, TRN shown",
        text: "Stock AED 10,000 plus VAT of AED 500. Paid. Treat the goods as sold this quarter, so the net amount is the cost of goods.",
        amountLabel: "AED 10,500",
        choices: classify,
        answer: "expense-vat",
        why: "Because the goods were sold, the AED 10,000 is cost. The AED 500 is recoverable input VAT.",
      },
      {
        id: "fee",
        title: "Management fee to Holding",
        from: "Lumen Trading to Lumen Holding",
        text: "Trading invoices Holding AED 5,000 plus VAT of AED 250 for management. There is no VAT group application.",
        amountLabel: "AED 5,250",
        choices: classify,
        answer: "eliminate",
        why: "In Trading's books it is revenue and output VAT, because there is no VAT group. In the group picture the AED 5,000 fee is eliminated. The VAT between them is still a real VAT entry until a VAT group exists.",
      },
      {
        id: "euro",
        title: "Invoice to a client in France",
        from: "Lumen Trading",
        text: "EUR 2,000. The classroom rate used on the day is AED 4, so the books show AED 8,000. You are told the export conditions are met. The rate is a teaching rate, not a Central Bank fixing.",
        amountLabel: "AED 8,000 classroom",
        choices: classify,
        answer: "zero-rated",
        why: "If the export conditions are met, there is no output VAT. Record revenue of AED 8,000 at the classroom rate. The peg card does not quote a dollar rate, and this invoice is in euros.",
      },
      {
        id: "no-trn",
        title: "Courier bill, no TRN",
        from: "A courier",
        text: "AED 1,000 plus a VAT line of AED 50. No TRN. Paid.",
        amountLabel: "AED 1,050",
        choices: classify,
        answer: "expense-gross",
        why: "No valid tax invoice, so no input VAT. The cost is AED 1,050.",
        trap: true,
      },
    ],
    bank: [
      { id: "b-stock", text: "Outgoing AED 10,500 wholesaler", inBooks: true, why: "The stock was paid." },
      { id: "b-courier", text: "Outgoing AED 1,050 courier", inBooks: true, why: "The courier was paid." },
      { id: "b-holding", text: "Incoming AED 5,250 from Holding", inBooks: false, why: "Holding has not paid the fee yet. Do not tick cash you do not have." },
      { id: "b-france", text: "Incoming euros from the French client", inBooks: false, why: "The export invoice is unpaid. There is no dirham receipt to tick." },
    ],
    vat: { outputAed: 1750, inputAed: 500 },
    statements: {
      profitAed: 31950,
      assetsAed: 53700,
      liabilitiesAed: 1750,
      equityAed: 51950,
      note: "Trading's own profit counts the local sale, the fee and the classroom export, and deducts the goods and the courier. Opening capital in this classroom is AED 20,000. Output VAT is AED 1,750 and recoverable input VAT is AED 500, so net VAT to pay is AED 1,250. In the group picture the AED 5,000 fee is eliminated against Holding's expense, so group profit is lower by that fee. The fee's VAT stays, because there is no VAT group.",
    },
  },
];

export function missionById(id: string): Mission | undefined {
  return MISSIONS.find((mission) => mission.id === id);
}

export interface MissionResult {
  score: number;
  total: number;
  mistakes: { id: string; why: string }[];
}

export function scoreMission(mission: Mission, input: { choices: Record<string, string>; bank: string[]; outputAed: number; inputAed: number }): MissionResult {
  const mistakes: { id: string; why: string }[] = [];
  let score = 0;
  let total = 0;
  for (const doc of mission.documents) {
    total += 1;
    if (input.choices[doc.id] === doc.answer) score += 1;
    else mistakes.push({ id: doc.id, why: doc.why });
  }
  for (const line of mission.bank) {
    total += 1;
    if (input.bank.includes(line.id) === line.inBooks) score += 1;
    else mistakes.push({ id: line.id, why: line.why });
  }
  total += 2;
  if (Math.abs(input.outputAed - mission.vat.outputAed) < 0.5) score += 1;
  else mistakes.push({ id: "vat-output", why: `Output VAT on the model answer is AED ${mission.vat.outputAed.toLocaleString("en-US")}.` });
  if (Math.abs(input.inputAed - mission.vat.inputAed) < 0.5) score += 1;
  else mistakes.push({ id: "vat-input", why: `Recoverable input VAT on the model answer is AED ${mission.vat.inputAed.toLocaleString("en-US")}.` });
  return { score, total, mistakes };
}
