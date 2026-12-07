import { Pill } from "../../components/ui/Pill";
import { type ContactStatus, statusInfo } from "../deals/stages";

export function StatusPill({ status }: { status: ContactStatus }) {
  const s = statusInfo(status);
  return (
    <Pill dot={s.dot} tint={s.tint}>
      {s.label}
    </Pill>
  );
}
