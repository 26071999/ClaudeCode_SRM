import { ArrowRight, Mail, Phone, StickyNote } from "lucide-react";
import { cn } from "../../lib/cn";

const STYLE = {
  note: { icon: StickyNote, tint: "bg-marigold/25", label: "Note" },
  call: { icon: Phone, tint: "bg-sea-green/20", label: "Call" },
  email: { icon: Mail, tint: "bg-cerulean/20", label: "Email" },
  stage: { icon: ArrowRight, tint: "bg-coral/22", label: "Stage change" },
} as const;

export function ActivityIcon({ type }: { type: keyof typeof STYLE }) {
  const { icon: Icon, tint, label } = STYLE[type];
  return (
    <span
      className={cn("grid size-[30px] flex-none place-items-center rounded-full text-midnight", tint)}
      title={label}
    >
      <Icon size={14} aria-label={label} />
    </span>
  );
}
