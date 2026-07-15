import type { HTMLAttributes } from "react";

export function Badge({ className = "", ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={`inline-flex min-h-7 items-center rounded-lg px-2 text-xs font-semibold ${className}`} {...props} />;
}
