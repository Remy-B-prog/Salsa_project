export const REVISION_SCORES = [1, 2, 3, 4, 5] as const;

export type RevisionScore = (typeof REVISION_SCORES)[number];

export function isRevisionScore(value: unknown): value is RevisionScore {
  return REVISION_SCORES.includes(value as RevisionScore);
}

export function getRevisionScore(movement: { revisionScore?: RevisionScore }): RevisionScore {
  return movement.revisionScore ?? 1;
}
