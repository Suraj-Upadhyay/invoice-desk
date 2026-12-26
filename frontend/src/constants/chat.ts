import type { ApprovalPolicy, GuardPolicy } from "@tensorpass/aiconnect";

export const C_RecordPaymentTool = "record_payment";

export const C_ChatTitle = "Ask about your invoices";

export const C_ChatSuggestions = [
  "Which invoices are overdue?",
  "Record ₹12,000 by UPI against invoice 14",
];

export const C_ToolLabels = {
  list_invoices: "Reading your invoices",
  get_invoice: "Reading the invoice",
  [C_RecordPaymentTool]: "Record a payment",
};

export const C_ChatGuards: GuardPolicy = {
  scope: "the invoices and payments of this account",
};

/** Reading runs on its own. A payment always waits for the visitor, and nothing can skip that. */
export const C_ChatApproval: ApprovalPolicy = {
  mode: "ask",
  rules: [{ tool: C_RecordPaymentTool, effect: "ask" }],
};

/**
 * What the visitor's AI is told before the first question. AI Connect keeps the conversation under
 * a hash of this text, so naming the account also keeps two accounts' conversations apart.
 */
export function chatInstructions(accountName: string): string {
  return [
    `You help the owner of ${accountName} with their invoices. All amounts are in Indian rupees.`,
    "Answer only from the tools, and read the invoices again when the visitor asks about them.",
    "Before you record a payment, make sure you know the invoice number, the amount and how it was paid.",
    "If recording a payment was interrupted, read the invoice first to see whether it was recorded.",
  ].join(" ");
}
