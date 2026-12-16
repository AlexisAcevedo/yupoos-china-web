export type DropPlacement = 'before' | 'after';

/**
 * Moves `sourceId` relative to `targetId` in `ids` without mutating the input array.
 */
export function reorderIdsByTarget(
  ids: readonly number[],
  sourceId: number,
  targetId: number,
  placement: DropPlacement
): number[] {
  if (sourceId === targetId) return [...ids];

  const sourceIndex = ids.indexOf(sourceId);
  const targetIndex = ids.indexOf(targetId);
  if (sourceIndex === -1 || targetIndex === -1) return [...ids];

  const next = ids.filter((id) => id !== sourceId);
  const nextTargetIndex = next.indexOf(targetId);
  const insertIndex = placement === 'before' ? nextTargetIndex : nextTargetIndex + 1;
  next.splice(insertIndex, 0, sourceId);
  return next;
}

/**
 * Steps `sourceId` one slot earlier (`-1`) or later (`1`), clamped to list bounds.
 */
export function reorderIdsByOffset(
  ids: readonly number[],
  sourceId: number,
  delta: -1 | 1
): number[] {
  const sourceIndex = ids.indexOf(sourceId);
  if (sourceIndex === -1) return [...ids];

  const targetIndex = Math.max(0, Math.min(ids.length - 1, sourceIndex + delta));
  if (targetIndex === sourceIndex) return [...ids];

  const next = [...ids];
  next.splice(sourceIndex, 1);
  next.splice(targetIndex, 0, sourceId);
  return next;
}

/**
 * Compares two numeric ID arrays for positional equality.
 */
export function arraysEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}
