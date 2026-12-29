import { describe, expect, it } from 'vitest';
import { computeSafeReadingPercentage } from '../../../frontend/src/components/DeepReadingProgress';

describe('DeepReadingProgress — Reading Percentage & TOC Logic', () => {
  it('returns 100% safely without NaN when short article fits viewport (BUG-ORCA-03 regression)', () => {
    expect(computeSafeReadingPercentage(0, 600, 800)).toBe(100);
    expect(computeSafeReadingPercentage(0, 600, 600)).toBe(100);
  });

  it('returns 0% at top of scrollable long article', () => {
    expect(computeSafeReadingPercentage(0, 2400, 800)).toBe(0);
  });

  it('calculates exact midpoint 50% progress', () => {
    expect(computeSafeReadingPercentage(800, 2400, 800)).toBe(50);
  });

  it('clamps negative rubber-band scroll to 0%', () => {
    expect(computeSafeReadingPercentage(-45, 2400, 800)).toBe(0);
  });

  it('clamps overscroll beyond bottom to 100%', () => {
    expect(computeSafeReadingPercentage(1950, 2400, 800)).toBe(100);
  });
});
