import type { T_Desk } from "@shared/types";
import { InvoiceChat } from "@/components/chat/InvoiceChat";
import { DeskHeader } from "@/components/desk/DeskHeader";
import { InvoiceTable } from "@/components/desk/InvoiceTable";
import { signOut } from "@/services/desk";

export function DeskPage({ desk, onChanged }: { desk: T_Desk; onChanged: () => void }) {
  const leave = () => void signOut().then(onChanged, onChanged);

  return (
    <main className="mx-auto grid max-w-5xl gap-5 px-4 py-6">
      <DeskHeader accountName={desk.account.name} usage={desk.usage} onSignOut={leave} />
      <InvoiceTable invoices={desk.invoices} />
      <InvoiceChat account={desk.account} invoices={desk.invoices} onToolCalled={onChanged} />
    </main>
  );
}
