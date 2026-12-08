// Stage order, labels and colours (concern 3). Class names are written out in full so Tailwind can find them.

export type Stage = "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";
export type ContactStatus = "lead" | "qualified" | "customer";

export interface StageInfo {
  key: Stage;
  label: string;
  probability: number;
  /** CSS colour for SVG charts (Risk 14). */
  color: string;
  dot: string;
  tint: string;
  bar: string;
  tintBar: string;
}

export const STAGES: StageInfo[] = [
  {
    key: "new",
    label: "New",
    probability: 20,
    color: "var(--color-sea-green)",
    dot: "bg-sea-green",
    tint: "bg-sea-green/18",
    bar: "bg-sea-green",
    tintBar: "bg-sea-green/22",
  },
  {
    key: "qualified",
    label: "Qualified",
    probability: 40,
    color: "var(--color-marigold)",
    dot: "bg-marigold",
    tint: "bg-marigold/18",
    bar: "bg-marigold",
    tintBar: "bg-marigold/22",
  },
  {
    key: "proposal",
    label: "Proposal",
    probability: 60,
    color: "var(--color-coral)",
    dot: "bg-coral",
    tint: "bg-coral/18",
    bar: "bg-coral",
    tintBar: "bg-coral/22",
  },
  {
    key: "negotiation",
    label: "Negotiation",
    probability: 80,
    color: "var(--color-cerulean)",
    dot: "bg-cerulean",
    tint: "bg-cerulean/18",
    bar: "bg-cerulean",
    tintBar: "bg-cerulean/22",
  },
  {
    key: "won",
    label: "Won",
    probability: 100,
    color: "var(--color-stage-won)",
    dot: "bg-stage-won",
    tint: "bg-stage-won/18",
    bar: "bg-stage-won",
    tintBar: "bg-stage-won/22",
  },
  {
    key: "lost",
    label: "Lost",
    probability: 0,
    color: "var(--color-stage-lost)",
    dot: "bg-stage-lost",
    tint: "bg-stage-lost/18",
    bar: "bg-stage-lost",
    tintBar: "bg-stage-lost/22",
  },
];

export const STAGE_KEYS: Stage[] = STAGES.map((s) => s.key);
export const OPEN_STAGES: Stage[] = ["new", "qualified", "proposal", "negotiation"];
export const CLOSED_STAGES: Stage[] = ["won", "lost"];

export function stageInfo(stage: Stage): StageInfo {
  return STAGES.find((s) => s.key === stage)!;
}

export function stageLabel(stage: Stage): string {
  return stageInfo(stage).label;
}

export const STATUSES: { key: ContactStatus; label: string; plural: string; dot: string; tint: string }[] = [
  { key: "lead", label: "Lead", plural: "Leads", dot: "bg-marigold", tint: "bg-marigold/18" },
  { key: "qualified", label: "Qualified", plural: "Qualified", dot: "bg-cerulean", tint: "bg-cerulean/18" },
  { key: "customer", label: "Customer", plural: "Customers", dot: "bg-sea-green", tint: "bg-sea-green/18" },
];

export function statusInfo(status: ContactStatus) {
  return STATUSES.find((s) => s.key === status)!;
}

/** Chart series colours in brand order, for Recharts. */
export const chartColors = {
  series: [
    "var(--color-sea-green)",
    "var(--color-marigold)",
    "var(--color-coral)",
    "var(--color-cerulean)",
    "var(--color-raspberry)",
  ],
  // "Other" in the pie has its own role token: Sea Mist in light mode (Slate next to Cerulean failed the
  // dataviz normal-vision check on white), a darker colour in dark mode (see app.css).
  other: "var(--color-chart-other)",
  won: "var(--color-sea-green)",
  lost: "var(--color-marigold)",
  grid: "var(--color-line)",
  axis: "var(--color-ink-muted)",
  stage: Object.fromEntries(STAGES.map((s) => [s.key, s.color])) as Record<Stage, string>,
};
