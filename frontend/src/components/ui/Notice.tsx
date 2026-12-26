import type { ReactNode } from "react";

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="bg-late-soft px-4 py-3 text-late">
      {children}
    </p>
  );
}
