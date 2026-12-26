import type { ComponentProps } from "react";

export function Button(props: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className="cursor-pointer rounded-lg border border-line bg-white px-3.5 py-2 hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      {...props}
    />
  );
}
