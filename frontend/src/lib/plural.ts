/** "1 deal", "3 deals", "1 activity", "2 activities". */
export function plural(n: number, one: string, many?: string): string {
  return `${n} ${n === 1 ? one : (many ?? `${one}s`)}`;
}
