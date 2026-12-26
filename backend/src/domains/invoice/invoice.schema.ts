import { z } from "zod";
import { C_InvoiceStatuses, C_PaymentMethods } from "../../../../shared/types.ts";

const C_MaxInvoiceNumber = 2_147_483_647;
const C_MaxPaymentRupees = 10_000_000;
const C_MaxCustomerLength = 80;

const invoiceNumber = z.number().int().positive().max(C_MaxInvoiceNumber);

/** What each tool accepts. The visitor's AI reads the descriptions, so they say when to use a field. */

export const listInvoicesSchema = z.object({
  status: z
    .enum(C_InvoiceStatuses)
    .optional()
    .describe(
      "unpaid: any invoice with money still owed, overdue ones included. " +
        "overdue: money still owed and past its due date. paid: nothing left to pay. " +
        "Leave it out for all.",
    ),
  customer: z
    .string()
    .min(1)
    .max(C_MaxCustomerLength)
    .optional()
    .describe("Part of the customer's name."),
});

export const getInvoiceSchema = z.object({
  number: invoiceNumber.describe("The invoice number, such as 14."),
});

export const recordPaymentSchema = z.object({
  invoiceNumber: invoiceNumber.describe("The number of the invoice that was paid."),
  amountRupees: z
    .number()
    .positive()
    .max(C_MaxPaymentRupees)
    .multipleOf(0.01)
    .describe("The amount received, in rupees, with at most two decimals."),
  method: z
    .enum(C_PaymentMethods)
    .describe("How the money arrived. Ask the visitor when they did not say."),
});
