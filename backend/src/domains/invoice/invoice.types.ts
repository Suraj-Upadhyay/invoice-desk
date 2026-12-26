import type { T_Invoice, T_InvoiceStatus, T_PaymentMethod } from "../../../../shared/types.ts";

/** An invoice as it is stored: whole paise, so no sum ever rounds. */
export interface T_InvoiceRecord {
  id: number;
  number: number;
  customer: string;
  dueOn: string;
  isLate: boolean;
  amountPaise: number;
  paidPaise: number;
}

export interface T_InvoiceFilter {
  status?: T_InvoiceStatus;
  customer?: string;
}

export interface T_NewPayment {
  invoiceNumber: number;
  amountRupees: number;
  method: T_PaymentMethod;
}

/** A payment as it is stored, tied to the tool call that recorded it. */
export interface T_PaymentRecord {
  accountId: string;
  invoiceId: number;
  callId: number;
  amountPaise: number;
  method: T_PaymentMethod;
}

export interface T_PaymentReceipt {
  recorded: T_NewPayment;
  invoice: T_Invoice;
}
