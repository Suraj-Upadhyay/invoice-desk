import type { T_Invoice } from "@shared/types";
import { StatusBadge } from "@/components/desk/StatusBadge";
import { formatDueDate, formatRupees } from "@/utility/format";

const C_Cell = "px-3.5 py-2.5 text-left whitespace-nowrap";
const C_AmountCell = "px-3.5 py-2.5 text-right whitespace-nowrap";

export function InvoiceTable({ invoices }: { invoices: T_Invoice[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-white">
      <table className="w-full tabular-nums">
        <thead className="text-sm text-muted">
          <tr>
            <th className={C_Cell}>Invoice</th>
            <th className={C_Cell}>Customer</th>
            <th className={C_Cell}>Due</th>
            <th className={C_AmountCell}>Amount</th>
            <th className={C_AmountCell}>Left to pay</th>
            <th className={C_Cell}>Status</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr key={invoice.number} className="border-t border-line">
              <td className={C_Cell}>{invoice.number}</td>
              <td className={C_Cell}>{invoice.customer}</td>
              <td className={C_Cell}>{formatDueDate(invoice.dueOn)}</td>
              <td className={C_AmountCell}>{formatRupees(invoice.amountRupees)}</td>
              <td className={C_AmountCell}>{formatRupees(invoice.balanceRupees)}</td>
              <td className={C_Cell}>
                <StatusBadge status={invoice.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
