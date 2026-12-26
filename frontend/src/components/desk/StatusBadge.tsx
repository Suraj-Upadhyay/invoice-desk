import type { T_InvoiceStatus } from "@shared/types";

const C_StatusStyles: Record<T_InvoiceStatus, string> = {
  unpaid: "bg-paper text-ink",
  overdue: "bg-late-soft text-late",
  paid: "bg-paid-soft text-paid",
};

export function StatusBadge({ status }: { status: T_InvoiceStatus }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-sm ${C_StatusStyles[status]}`}>{status}</span>
  );
}
