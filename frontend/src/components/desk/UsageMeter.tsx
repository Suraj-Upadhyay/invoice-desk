import type { T_Usage } from "@shared/types";

export function UsageMeter({ usage }: { usage: T_Usage }) {
  return (
    <label className="grid grid-cols-[auto_auto] gap-x-3 text-sm text-muted">
      <span>AI actions this month</span>
      <strong className="text-right text-ink">
        {usage.used} of {usage.limit}
      </strong>
      <meter className="col-span-full w-full" min={0} max={usage.limit} value={usage.used} />
    </label>
  );
}
