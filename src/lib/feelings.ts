export const FEELINGS = [
  ['angry', 'Angry'],
  ['anxious', 'Anxious'],
  ['sad', 'Sad'],
  ['lonely', 'Lonely'],
  ['overwhelmed', 'Overwhelmed'],
] as const;

export type Feeling = (typeof FEELINGS)[number][0];

export const FEELING_LABELS: Record<Feeling, string> = Object.fromEntries(FEELINGS) as Record<Feeling, string>;

export function parseFeeling(value: unknown): Feeling | undefined {
  return typeof value === 'string' && FEELINGS.some(([k]) => k === value) ? (value as Feeling) : undefined;
}
