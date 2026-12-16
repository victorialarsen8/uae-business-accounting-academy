export interface ScenarioChoice {
  id: string;
  label: string;
  next: string;
  points: number;
  consequence: string;
}

export interface ScenarioNode {
  type: "choice";
  prompt: string;
  scene: string;
  choices: ScenarioChoice[];
}

export interface ScenarioEnd {
  type: "end";
  title: string;
  debrief: string;
  best: boolean;
}

export interface Scenario {
  id: string;
  moduleId: string;
  title: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  intro: string;
  start: string;
  nodes: Record<string, ScenarioNode | ScenarioEnd>;
}

export const SCENARIOS: Scenario[] = [
  {
    id: "personal-card",
    moduleId: "m01",
    title: "The company card at dinner",
    difficulty: "beginner",
    intro: "Hajar pays for a family dinner with the company card. The waiter has already taken it.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "What do you do with the AED 640?",
        scene: "Dubai, Thursday night. The card says the company name.",
        choices: [
          { id: "expense", label: "Book it as a business meal", next: "expense-end", points: 0, consequence: "The company just paid for a private dinner, and the books call it a cost." },
          { id: "shareholder", label: "Book it as owed by the shareholder", next: "good-end", points: 2, consequence: "The company is repaid in the books. Profit is not touched." },
          { id: "ignore", label: "Leave it until year end", next: "ignore-end", points: 0, consequence: "The company bank account will not match, and the dinner hides inside the difference." },
        ],
      },
      "good-end": { type: "end", title: "The company stays separate", debrief: "The best path is to record the private spend as owed by the owner, not as an expense. A company card does not turn a family dinner into a business cost.", best: true },
      "expense-end": { type: "end", title: "Profit is too low", debrief: "Calling it a business meal understates profit and mixes two people. The best path was a shareholder balance.", best: false },
      "ignore-end": { type: "end", title: "The bank account will not tie", debrief: "Waiting hides the item. Record it now, as owed by the shareholder.", best: false },
    },
  },
  {
    id: "free-zone-tax-free",
    moduleId: "m02",
    title: "The licence that 'cancels tax'",
    difficulty: "beginner",
    intro: "A neighbour says a RAKEZ licence means no VAT and no corporate tax.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "What do you tell the owner?",
        scene: "Ras Al Khaimah free zone, a new licence on the desk.",
        choices: [
          { id: "skip", label: "Skip registration. The zone handles it", next: "bad", points: 0, consequence: "The licence is not a tax assessment." },
          { id: "separate", label: "Read the licence, then test VAT and corporate tax separately", next: "good", points: 2, consequence: "Three layers stay apart: the licence, VAT, and corporate tax." },
        ],
      },
      good: { type: "end", title: "Three different questions", debrief: "A free-zone licence does not cancel federal VAT or corporate tax. The best path is to test each one on its own facts.", best: true },
      bad: { type: "end", title: "The zone is not the FTA", debrief: "The neighbour's sentence is the mistake. Check the thresholds and the free-zone corporate tax conditions. Do not skip them because of the letterhead.", best: false },
    },
  },
  {
    id: "pay-the-rent",
    moduleId: "m03",
    title: "Which side is the bank account?",
    difficulty: "beginner",
    intro: "You pay the office rent from the company bank account.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "How does the bank account move?",
        scene: "The transfer has left the account.",
        choices: [
          { id: "debit-bank", label: "Debit the bank account, because money was spent", next: "bad", points: 0, consequence: "The bank account balance goes up in the books while the real account goes down." },
          { id: "credit-bank", label: "Credit the bank account, debit the rent", next: "good", points: 2, consequence: "The asset falls. The cost rises. The entry balances." },
        ],
      },
      good: { type: "end", title: "The bank account fell", debrief: "Paying cash is a credit to the bank account. The best path debits rent, or the payable you are clearing, and credits the bank account.", best: true },
      bad: { type: "end", title: "The books went the wrong way", debrief: "A debit increases an asset. The bank account is an asset, and it just decreased. Credit the bank account.", best: false },
    },
  },
  {
    id: "missing-trn",
    moduleId: "m04",
    title: "The invoice with no TRN",
    difficulty: "intermediate",
    intro: "A supplier bill for AED 8,000 plus AED 400 'VAT' has no tax registration number.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "What do you do before you recover the AED 400?",
        scene: "The PDF is named tax-invoice, but the TRN box is empty.",
        choices: [
          { id: "recover", label: "Recover the VAT. The word VAT is enough", next: "bad", points: 0, consequence: "You may have claimed input tax the document does not support." },
          { id: "ask", label: "Ask for a proper tax invoice before recovering anything", next: "good", points: 2, consequence: "The cost can still be recorded. The VAT waits." },
          { id: "ignore", label: "Do not record the bill at all", next: "mid", points: 1, consequence: "The expense disappears as well as the VAT." },
        ],
      },
      good: { type: "end", title: "The document has to earn the recovery", debrief: "The best path is to record the purchase and refuse the input VAT until a valid tax invoice, with a TRN, is in the file. A filename is not a tax invoice.", best: true },
      bad: { type: "end", title: "The claim is ahead of the paper", debrief: "Recovering VAT from a document with no TRN is the trap. Ask for the invoice the law describes.", best: false },
      mid: { type: "end", title: "You lost the cost as well", debrief: "Ignoring the whole bill hides an expense. Record the cost, and hold the VAT.", best: false },
    },
  },
  {
    id: "profit-is-not-cash",
    moduleId: "m05",
    title: "The month that looks rich",
    difficulty: "intermediate",
    intro: "You invoiced AED 80,000 this month. The bank barely moved. The owner wants to know the profit.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "What do you show them first?",
        scene: "The bank app is open next to the sales list.",
        choices: [
          { id: "bank", label: "The bank balance. That is the profit", next: "bad", points: 0, consequence: "Unpaid invoices and unpaid bills are invisible." },
          { id: "both", label: "Profit on the invoice basis, and a separate sentence about cash", next: "good", points: 2, consequence: "They can see earnings and still see the hole in the bank account." },
        ],
      },
      good: { type: "end", title: "Two pictures", debrief: "The best path keeps profit and cash apart. The invoice can be revenue before the dirham arrives. Say both.", best: true },
      bad: { type: "end", title: "The bank account is not the profit", debrief: "A quiet bank account can sit next to a real profit, or the reverse. Start with the accrual picture, then explain the cash.", best: false },
    },
  },
  {
    id: "discount-without-vat",
    moduleId: "m06",
    title: "A discount 'without VAT'",
    difficulty: "intermediate",
    intro: "A client asks for 10% off if they pay cash, and adds: don't put VAT on the discount.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "The fee was AED 20,000 plus 5% VAT. They want AED 2,000 off. What do you do?",
        scene: "The message is on WhatsApp. The invoice is not issued yet.",
        choices: [
          { id: "skip-vat", label: "Drop AED 2,000 and leave the VAT on the original AED 20,000", next: "bad", points: 0, consequence: "The VAT no longer matches the price you actually charged." },
          { id: "reprice", label: "Reduce the price first, then charge 5% on what they really pay", next: "good", points: 2, consequence: "The tax follows the consideration. The invoice shows the net, the VAT and the gross." },
          { id: "cash-no-invoice", label: "Take the cash and skip the invoice", next: "worse", points: 0, consequence: "The sale leaves the books, and so does the tax." },
        ],
      },
      good: { type: "end", title: "VAT follows the price", debrief: "The best path is to agree the discount in the price, then apply 5% to the amount payable. A cash discount is not a way to leave VAT behind. This is standard-rated teaching, not a special cash rule.", best: true },
      bad: { type: "end", title: "The VAT is stranded", debrief: "VAT is calculated on the consideration. If the price falls, the VAT falls with it. Reissue the figures before you print.", best: false },
      worse: { type: "end", title: "No invoice, no record", debrief: "Skipping the invoice is not a discount. Record the reduced price and the VAT on that price.", best: false },
    },
  },
  {
    id: "fta-visit",
    moduleId: "m07",
    title: "The FTA asks for the file",
    difficulty: "advanced",
    intro: "An officer will look at one VAT period. You have a morning to put the file on the table.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "What do you hand over first?",
        scene: "The return, the bank export, and a drawer of PDFs.",
        choices: [
          { id: "story", label: "A tidy summary you typed this morning, without the invoices", next: "bad", points: 0, consequence: "The summary is not the evidence." },
          { id: "file", label: "The return, the tax invoices, the import papers, and the bank lines that match them", next: "good", points: 2, consequence: "Each line on the return can be walked back to a document." },
          { id: "delay", label: "Ask them to come back next quarter", next: "mid", points: 0, consequence: "The records were supposed to exist already." },
        ],
      },
      good: { type: "end", title: "The return has a trail", debrief: "The best path is the documents behind the return: tax invoices with TRNs, import declarations, and the bank account lines. A fresh spreadsheet is a map, not the file.", best: true },
      bad: { type: "end", title: "The story has no paper", debrief: "Hand over the records the return was built from. Do not substitute a narrative.", best: false },
      mid: { type: "end", title: "The file should already be there", debrief: "Delay does not create invoices. Gather the return, the tax invoices and the bank account lines, and say what is missing.", best: false },
    },
  },
  {
    id: "late-ct",
    moduleId: "m08",
    title: "The corporate tax return is late",
    difficulty: "advanced",
    intro: "The financial year ended nine months ago. The return is not filed. Someone suggests waiting until the accounts are 'perfect'.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "What do you do?",
        scene: "The deadline on the fact card is nine months after the year end.",
        choices: [
          { id: "wait", label: "Wait. A late perfect return is better", next: "bad", points: 0, consequence: "The deadline does not move because the spreadsheet is unfinished." },
          { id: "file", label: "File on the figures you can support, and correct later if you must", next: "good", points: 2, consequence: "You meet the clock. A voluntary disclosure is the tool for a real mistake, not a reason to miss the date." },
          { id: "zero", label: "File zeros so the date is met", next: "mid", points: 0, consequence: "Zeros you do not believe are not a return. They are a second problem." },
        ],
      },
      good: { type: "end", title: "The date is the date", debrief: "The best path is to file a return you can support by the nine-month deadline, and use the proper correction route if a figure later changes. Waiting for perfect is how returns become late. This is not a filing service.", best: true },
      bad: { type: "end", title: "Perfect arrived after the deadline", debrief: "File what the records support. Do not let polish push you past nine months.", best: false },
      mid: { type: "end", title: "Zeros are not a strategy", debrief: "A placeholder return is still a statement to the FTA. Use the numbers the books can stand behind.", best: false },
    },
  },
  {
    id: "duty-in-the-stock",
    moduleId: "m09",
    title: "The shipment that looked cheap",
    difficulty: "advanced",
    intro: "Goods arrive CIF. Duty is on the assessment. Import VAT is recoverable. The buyer wants the stock cost to be the supplier invoice only.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "What enters the stock cost?",
        scene: "Ras Al Khaimah, the declaration is in the folder.",
        choices: [
          { id: "invoice", label: "Only the supplier invoice", next: "bad", points: 0, consequence: "Duty is missing from the cost, so the margin is a fiction." },
          { id: "landed", label: "Invoice, freight you paid, and duty. Park recoverable VAT outside the stock", next: "good", points: 2, consequence: "The shelf cost is honest, and the VAT return still gets its input tax." },
          { id: "everything", label: "Invoice, duty and the import VAT, all inside stock", next: "mid", points: 1, consequence: "The stock is heavy by a tax you can recover." },
        ],
      },
      good: { type: "end", title: "Landed cost, not the PDF total", debrief: "The best path puts non-recoverable costs into stock and leaves recoverable import VAT in the VAT account. The HS code, not a memory of 5%, decides a real duty rate.", best: true },
      bad: { type: "end", title: "The margin forgot the duty", debrief: "Add the duty. Check the assessment. Do not price off the commercial invoice alone.", best: false },
      mid: { type: "end", title: "The VAT is not a cost", debrief: "Recoverable import VAT does not belong in stock. Duty usually does.", best: false },
    },
  },
  {
    id: "shareholder-flight",
    moduleId: "m10",
    title: "A personal flight on the company card",
    difficulty: "intermediate",
    intro: "The owner books a private flight on the company card and asks payroll to 'put it through as a bonus'.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "How is it recorded?",
        scene: "The card statement says an airline. There is no client and no ticket for staff travel.",
        choices: [
          { id: "bonus", label: "Call it a bonus with no payroll", next: "bad", points: 0, consequence: "It misses payroll, and it is still not a business cost." },
          { id: "owed", label: "The shareholder owes the company, unless you actually run it through payroll", next: "good", points: 2, consequence: "Either it is a real wage, with the wage records, or it is a private draw." },
          { id: "travel", label: "Book it as staff travel", next: "mid", points: 0, consequence: "The trip was private. The label does not change that." },
        ],
      },
      good: { type: "end", title: "Private is private", debrief: "The best path is a shareholder balance, or a real payroll item with the records that go with pay. Do not park a holiday in travel.", best: true },
      bad: { type: "end", title: "A bonus needs to be pay", debrief: "Naming it a bonus without treating it as pay helps nobody. Owed by the shareholder is the clean default for a private flight.", best: false },
      mid: { type: "end", title: "The ticket tells on you", debrief: "Staff travel needs a staff purpose. This flight did not have one.", best: false },
    },
  },
  {
    id: "price-below-cost",
    moduleId: "m11",
    title: "The quote that cannot pay the rent",
    difficulty: "intermediate",
    intro: "A café catering job would bring AED 40,000 of revenue. Direct costs, the food and the extra staff, are AED 36,000. The monthly rent, shared across jobs, needs more than the AED 4,000 left.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "What do you tell the owner before they sign?",
        scene: "A café in Dubai. The catering quote is on the screen, exclusive of VAT.",
        choices: [
          { id: "gross", label: "Gross profit is positive, so take it", next: "bad", points: 0, consequence: "The job does not cover its share of the office." },
          { id: "full", label: "Show the AED 4,000 left, then the rent it still has to help pay", next: "good", points: 2, consequence: "They see contribution, not a victory." },
        ],
      },
      good: { type: "end", title: "Contribution is not profit", debrief: "The best path puts overheads next to the gross margin before the quote goes out. A positive remainder can still lose money.", best: true },
      bad: { type: "end", title: "The rent was off-stage", debrief: "Gross profit ignoring the office is how busy companies stay poor. Show both.", best: false },
    },
  },
  {
    id: "one-person-pays",
    moduleId: "m12",
    title: "The same person requests and pays",
    difficulty: "advanced",
    intro: "The office manager finds the supplier, approves the bill, and sends the transfer.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "What do you change?",
        scene: "Three steps, one login.",
        choices: [
          { id: "trust", label: "Leave it. They have been here for years", next: "bad", points: 0, consequence: "Tenure is not a control." },
          { id: "split", label: "A second person approves the payment against the invoice", next: "good", points: 2, consequence: "The request and the payment are no longer the same hands." },
        ],
      },
      good: { type: "end", title: "Two pairs of eyes", debrief: "The best path splits the duties. The person who asks for the payment should not be the only person who can send it.", best: true },
      bad: { type: "end", title: "Familiar is not the same as checked", debrief: "Add a second approval. A long service record is not a reconciliation.", best: false },
    },
  },
  {
    id: "internal-fee",
    moduleId: "m13",
    title: "The fee the group charged itself",
    difficulty: "advanced",
    intro: "Trading invoices Holding AED 20,000 for management. Both books record it. The owner adds the two profits and smiles.",
    start: "start",
    nodes: {
      start: {
        type: "choice",
        prompt: "What happens to that AED 20,000 in the group picture?",
        scene: "Two trial balances, one owner.",
        choices: [
          { id: "keep", label: "Keep it. The group earned it", next: "bad", points: 0, consequence: "The group sold nothing to the outside world." },
          { id: "eliminate", label: "Eliminate the income and the expense on the consolidation", next: "good", points: 2, consequence: "Each company's books stay intact. The worksheet removes the internal pair." },
          { id: "delete", label: "Delete the invoice from Trading's books", next: "mid", points: 0, consequence: "Trading's own accounts are now wrong." },
        ],
      },
      good: { type: "end", title: "Internal is not external", debrief: "The best path leaves both ledgers alone and eliminates the fee on the group worksheet. A VAT group or a corporate tax group is a separate application. This story did not file either.", best: true },
      bad: { type: "end", title: "The smile was the double count", debrief: "Adding both profits counts the fee as outside income. Eliminate it.", best: false },
      mid: { type: "end", title: "Do not vandalise the subsidiary", debrief: "Deletion is not consolidation. Reverse nothing in Trading. Eliminate on the worksheet.", best: false },
    },
  },
];

export function scenarioById(id: string): Scenario | undefined {
  return SCENARIOS.find((scenario) => scenario.id === id);
}

export function scenarioForModule(moduleId: string): Scenario | undefined {
  return SCENARIOS.find((scenario) => scenario.moduleId === moduleId);
}

export function walkScenario(scenario: Scenario, choiceIds: string[]): { score: number; total: number; endId: string; best: boolean; debrief: string } {
  let nodeId = scenario.start;
  let score = 0;
  const picked = [...choiceIds];
  for (let guard = 0; guard < 12; guard += 1) {
    const node = scenario.nodes[nodeId];
    if (!node) return { score, total: maxScenarioScore(scenario), endId: nodeId, best: false, debrief: "This path stopped short." };
    if (node.type === "end") {
      return { score, total: maxScenarioScore(scenario), endId: nodeId, best: node.best, debrief: node.debrief };
    }
    const wanted = picked.shift();
    const choice = node.choices.find((item) => item.id === wanted) ?? node.choices[0];
    score += choice.points;
    nodeId = choice.next;
  }
  return { score, total: maxScenarioScore(scenario), endId: nodeId, best: false, debrief: "This path did not finish." };
}

export function maxScenarioScore(scenario: Scenario): number {
  let best = 0;
  const visit = (id: string, score: number, depth: number) => {
    if (depth > 12) return;
    const node = scenario.nodes[id];
    if (!node || node.type === "end") {
      best = Math.max(best, score);
      return;
    }
    for (const choice of node.choices) visit(choice.next, score + choice.points, depth + 1);
  };
  visit(scenario.start, 0, 0);
  return best;
}

export function bestChoiceIds(scenario: Scenario): string[] {
  let winner: { score: number; ids: string[] } = { score: -1, ids: [] };
  const visit = (id: string, score: number, ids: string[], depth: number) => {
    if (depth > 12) return;
    const node = scenario.nodes[id];
    if (!node || node.type === "end") {
      if (score > winner.score) winner = { score, ids };
      return;
    }
    for (const choice of node.choices) visit(choice.next, score + choice.points, [...ids, choice.id], depth + 1);
  };
  visit(scenario.start, 0, [], 0);
  return winner.ids;
}
