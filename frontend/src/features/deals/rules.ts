// The same deal rules as backend/accountable/crm/rules.py, tested against shared/rule-cases.json (Risk 2).
import { OPEN_STAGES, type Stage, stageInfo } from "./stages";

export function defaultProbability(stage: Stage): number {
  return stageInfo(stage).probability;
}

/** Open stage and a close date before today. Dates are "YYYY-MM-DD", so text order is date order. */
export function isLate(stage: Stage, closeDate: string | null | undefined, today: string): boolean {
  return OPEN_STAGES.includes(stage) && !!closeDate && closeDate < today;
}

/** value x probability / 100, rounded half up to whole cents. */
export function expectedCents(valueCents: number, probability: number): number {
  return Math.floor((valueCents * probability + 50) / 100);
}

export function expectedRevenue(value: number, probability: number): number {
  return expectedCents(Math.round(value * 100), probability) / 100;
}
