import type { HTMLAttributes } from "react";

export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`glass-panel rounded-xl border border-white/10 shadow-resting ${className}`} {...props} />;
}
