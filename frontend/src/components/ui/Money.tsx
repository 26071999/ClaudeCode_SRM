import { money, moneyShort } from "../../lib/format";
import { cn } from "../../lib/cn";

export function Money({ value, short, className }: { value: number; short?: boolean; className?: string }) {
  return <span className={cn("num", className)}>{short ? moneyShort(value) : money(value)}</span>;
}
