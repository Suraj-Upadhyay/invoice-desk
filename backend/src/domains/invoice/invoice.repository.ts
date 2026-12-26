import type { T_Queryable } from "../../database/index.ts";
import type { T_InvoiceFilter, T_InvoiceRecord, T_PaymentRecord } from "./invoice.types.ts";

const C_MaxListed = 25;

const C_SelectInvoices = `
  SELECT invoices.id, invoices.number, invoices.customer, invoices.due_on AS "dueOn",
         invoices.due_on < current_date AS "isLate",
         invoices.amount_paise AS "amountPaise",
         coalesce(sum(payments.amount_paise), 0)::bigint AS "paidPaise"
    FROM invoices
    LEFT JOIN payments
      ON payments.account_id = invoices.account_id AND payments.invoice_id = invoices.id`;

/** Every query names the account, so one account can never read or pay another's invoice. */
export class InvoiceRepository {
  private readonly db: T_Queryable;

  constructor(db: T_Queryable) {
    this.db = db;
  }

  async list(accountId: string, { status, customer }: T_InvoiceFilter): Promise<T_InvoiceRecord[]> {
    const { rows } = await this.db.query<T_InvoiceRecord>(
      `${C_SelectInvoices}
        WHERE invoices.account_id = $1
          AND ($2::text IS NULL OR strpos(lower(invoices.customer), lower($2)) > 0)
        GROUP BY invoices.id
       HAVING $3::text IS NULL
           OR (
             ($3 = 'paid') = (invoices.amount_paise = coalesce(sum(payments.amount_paise), 0))
             AND ($3 <> 'overdue' OR invoices.due_on < current_date)
           )
        ORDER BY invoices.due_on, invoices.number
        LIMIT ${C_MaxListed}`,
      [accountId, customer ?? null, status ?? null],
    );
    return rows;
  }

  async find(accountId: string, number: number): Promise<T_InvoiceRecord | null> {
    const { rows } = await this.db.query<T_InvoiceRecord>(
      `${C_SelectInvoices}
        WHERE invoices.account_id = $1 AND invoices.number = $2
        GROUP BY invoices.id`,
      [accountId, number],
    );
    return rows[0] ?? null;
  }

  /** Holds the invoice until the transaction ends, so two payments on it take turns. */
  async lock(accountId: string, number: number): Promise<void> {
    await this.db.query("SELECT 1 FROM invoices WHERE account_id = $1 AND number = $2 FOR UPDATE", [
      accountId,
      number,
    ]);
  }

  async insertPayment(payment: T_PaymentRecord): Promise<void> {
    const { accountId, invoiceId, callId, amountPaise, method } = payment;
    await this.db.query(
      `INSERT INTO payments (account_id, invoice_id, tool_call_id, amount_paise, method)
       VALUES ($1, $2, $3, $4, $5)`,
      [accountId, invoiceId, callId, amountPaise, method],
    );
  }
}
