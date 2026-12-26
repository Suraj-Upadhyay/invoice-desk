/** What the server sends and the page shows. Both sides import these, so they cannot drift apart. */

export const C_InvoiceStatuses = ["unpaid", "overdue", "paid"] as const;
export type T_InvoiceStatus = (typeof C_InvoiceStatuses)[number];

export const C_PaymentMethods = ["bank_transfer", "upi", "cash", "card"] as const;
export type T_PaymentMethod = (typeof C_PaymentMethods)[number];

export interface T_Invoice {
  number: number;
  customer: string;
  dueOn: string;
  status: T_InvoiceStatus;
  amountRupees: number;
  paidRupees: number;
  balanceRupees: number;
}

export interface T_Account {
  id: string;
  name: string;
}

export interface T_Usage {
  used: number;
  limit: number;
}

export interface T_Desk {
  account: T_Account;
  invoices: T_Invoice[];
  usage: T_Usage;
}
