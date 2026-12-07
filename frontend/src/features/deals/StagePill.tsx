import { Pill } from "../../components/ui/Pill";
import { type Stage, stageInfo } from "./stages";

export function StagePill({ stage }: { stage: Stage }) {
  const s = stageInfo(stage);
  return (
    <Pill dot={s.dot} tint={s.tint}>
      {s.label}
    </Pill>
  );
}
