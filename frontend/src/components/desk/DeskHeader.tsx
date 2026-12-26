import type { T_Usage } from "@shared/types";
import { UsageMeter } from "@/components/desk/UsageMeter";
import { Button } from "@/components/ui/Button";

export function DeskHeader({
  accountName,
  usage,
  onSignOut,
}: {
  accountName: string;
  usage: T_Usage;
  onSignOut: () => void;
}) {
  return (
    <header className="flex flex-wrap items-center gap-4">
      <h1 className="grow text-2xl font-bold">{accountName}</h1>
      <UsageMeter usage={usage} />
      <Button onClick={onSignOut}>Sign out</Button>
    </header>
  );
}
