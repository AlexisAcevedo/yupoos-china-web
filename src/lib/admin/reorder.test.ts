import { describe, expect, it } from 'vitest';
import {
  arraysEqual,
  reorderIdsByOffset,
  reorderIdsByTarget,
} from './reorder';

describe('reorderIdsByTarget', () => {
  it('moves an item before or after a target earlier in the list', () => {
    expect(reorderIdsByTarget([1, 2, 3, 4], 4, 2, 'before')).toEqual([1, 4, 2, 3]);
    expect(reorderIdsByTarget([1, 2, 3, 4], 4, 2, 'after')).toEqual([1, 2, 4, 3]);
  });

  it('moves an item before or after a target later in the list', () => {
    expect(reorderIdsByTarget([1, 2, 3, 4], 1, 3, 'before')).toEqual([2, 1, 3, 4]);
    expect(reorderIdsByTarget([1, 2, 3, 4], 1, 3, 'after')).toEqual([2, 3, 1, 4]);
  });

  it('returns an equivalent copy when dropping on self or missing IDs', () => {
    const base = [10, 20, 30];
    const selfDrop = reorderIdsByTarget(base, 20, 20, 'before');
    expect(selfDrop).toEqual(base);
    expect(selfDrop).not.toBe(base);
    expect(reorderIdsByTarget(base, 99, 20, 'after')).toEqual(base);
    expect(reorderIdsByTarget(base, 20, 99, 'before')).toEqual(base);
  });

  it('keeps an already-adjacent no-op drop unchanged', () => {
    const base = [1, 2, 3];
    const next = reorderIdsByTarget(base, 1, 2, 'before');
    expect(arraysEqual(base, next)).toBe(true);
  });
});

describe('reorderIdsByOffset', () => {
  it('moves an item one step earlier or later and clamps at boundaries', () => {
    expect(reorderIdsByOffset([1, 2, 3], 2, -1)).toEqual([2, 1, 3]);
    expect(reorderIdsByOffset([1, 2, 3], 2, 1)).toEqual([1, 3, 2]);
    expect(reorderIdsByOffset([1, 2, 3], 1, -1)).toEqual([1, 2, 3]);
    expect(reorderIdsByOffset([1, 2, 3], 3, 1)).toEqual([1, 2, 3]);
    expect(reorderIdsByOffset([1, 2, 3], 99, 1)).toEqual([1, 2, 3]);
  });
});
