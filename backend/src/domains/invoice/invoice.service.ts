import type { T_Invoice, T_InvoiceStatus } from "../../../../shared/types.ts";
import { ToolRefusal } from "../../utility/error.util.ts";
import { toPaise, toRupees } from "../../utility/money.util.ts";
import type { InvoiceRepository } from "./invoice.repository.ts";
import type {
  T_InvoiceFilter,
  T_InvoiceRecord,
  T_NewPayment,
  T_PaymentReceipt,
} from "./invoice.types.ts";

export class InvoiceService {
  private readonly invoiceRepository: InvoiceRepository;

  constructor(invoiceRepository: InvoiceRepository) {
    this.invoiceRepository = invoiceRepository;
  }

  async list(accountId: string, filter: T_InvoiceFilter = {}): Promise<T_Invoice[]> {
    const records = await this.invoiceRepository.list(accountId, filter);
    return records.map((record) => this.toInvoice(record));
  }

  async get(accountId: string, number: number): Promise<T_Invoice> {
    return this.toInvoice(await this.findOrRefuse(accountId, number));
  }

  /** Needs a repository inside a transaction: the lock has to last until the payment is saved. */
  async recordPayment(
    accountId: string,
    callId: number,
    payment: T_NewPayment,
  ): Promise<T_PaymentReceipt> {
    await this.invoiceRepository.lock(accountId, payment.invoiceNumber);
    const invoice = await this.findOrRefuse(accountId, payment.invoiceNumber);

    const amountPaise = toPaise(payment.amountRupees);
    const balancePaise = invoice.amountPaise - invoice.paidPaise;
    if (amountPaise > balancePaise) {
      throw new ToolRefusal(
        `Invoice ${invoice.number} has ₹${toRupees(balancePaise)} left to pay, which is less ` +
          `than ₹${payment.amountRupees}. Nothing was recorded.`,
      );
    }

    await this.invoiceRepository.insertPayment({
      accountId,
      invoiceId: invoice.id,
      callId,
      amountPaise,
      method: payment.method,
    });
    const paidPaise = invoice.paidPaise + amountPaise;
    return { recorded: payment, invoice: this.toInvoice({ ...invoice, paidPaise }) };
  }

  private async findOrRefuse(accountId: string, number: number): Promise<T_InvoiceRecord> {
    const record = await this.invoiceRepository.find(accountId, number);
    if (!record) {
      throw new ToolRefusal(`There is no invoice ${number} in this account.`);
    }
    return record;
  }

  private toInvoice(record: T_InvoiceRecord): T_Invoice {
    const balancePaise = record.amountPaise - record.paidPaise;
    return {
      number: record.number,
      customer: record.customer,
      dueOn: record.dueOn,
      status: this.statusOf(balancePaise, record.isLate),
      amountRupees: toRupees(record.amountPaise),
      paidRupees: toRupees(record.paidPaise),
      balanceRupees: toRupees(balancePaise),
    };
  }

  private statusOf(balancePaise: number, isLate: boolean): T_InvoiceStatus {
    if (balancePaise === 0) {
      return "paid";
    }
    return isLate ? "overdue" : "unpaid";
  }
}
