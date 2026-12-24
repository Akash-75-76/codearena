/** Days to wait after each good solve. Every success moves the problem further away. */
export const GAPS = [1, 3, 7, 21, 60];
const DAY = 24 * 60 * 60 * 1000;

export type ReviewState = { stage: number; slipped: boolean; dueAt: Date };

/** Works out the next review after a submission. Returns null when nothing changes. */
export function nextReview(current: ReviewState | null, accepted: boolean, now: Date): ReviewState | null {
  const due = (stage: number) => new Date(now.getTime() + GAPS[stage]! * DAY);
  if (!current) return accepted ? { stage: 0, slipped: false, dueAt: due(0) } : null;
  // Practising before the due day is fine, but it doesn't prove you still remember.
  if (now < current.dueAt) return null;
  if (!accepted) return current.slipped ? null : { ...current, slipped: true };
  const stage = current.slipped ? 0 : Math.min(current.stage + 1, GAPS.length - 1);
  return { stage, slipped: false, dueAt: due(stage) };
}
