import type { ToolCall } from "@tensorpass/aiconnect";
import type { T_Invoice, T_PaymentMethod } from "@shared/types";
import { C_PaymentMethodNames } from "@/constants";
import { formatRupees } from "@/utility/format";

/**
 * What the visitor approves. The customer comes from the page's own invoices, not from the AI, so
 * a wrong invoice number shows up as a wrong name.
 */
export function PaymentDetails({ call, invoices }: { call: ToolCall; invoices: T_Invoice[] }) {
  const { invoiceNumber, amountRupees, method } = call.arguments;
  const customer = invoices.find(({ number }) => number === invoiceNumber)?.customer;

  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
      <dt className="text-muted">Amount</dt>
      <dd className="font-semibold">{formatRupees(Number(amountRupees))}</dd>
      <dt className="text-muted">Invoice</dt>
      <dd className="font-semibold">
        {String(invoiceNumber)}, {customer ?? "not on this page"}
      </dd>
      <dt className="text-muted">Paid by</dt>
      <dd className="font-semibold">
        {C_PaymentMethodNames[method as T_PaymentMethod] ?? String(method)}
      </dd>
    </dl>
  );
}
