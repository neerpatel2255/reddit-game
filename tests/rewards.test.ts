import { describe, expect, it } from 'vitest';
import { purchaseItem, rewardForSubmission, weekKey } from '../src/server/services/rewardService';
import { updateStreak } from '../src/server/services/streakService';
import { EMPTY_PROFILE } from '../src/shared/constants';

describe('reward economy and streaks', () => {
  it('calculates score bonus correctly without stacking', () => {
    const profile = EMPTY_PROFILE();
    expect(rewardForSubmission({ totalScore: 100, breakdown: { habitat: 30, synergies: 30, biodiversity: 20, population: 20 }, compatibleCount: 8, thrivingSpecies: [], interactions: [], suggestions: [], cellFeedback: {} }, profile, '2026-12-05')).toBe(40);
  });

  it('advances streaks consecutively', () => {
    const profile = { ...EMPTY_PROFILE(), streak: 3, lastPlayedDay: '2026-12-04' };
    const next = updateStreak(profile, '2026-12-05');
    expect(next.streak).toBe(4);
    expect(next.bestStreak).toBe(4);
  });

  it('resets streak on missed days', () => {
    const profile = { ...EMPTY_PROFILE(), streak: 5, bestStreak: 5, lastPlayedDay: '2026-12-02' };
    const next = updateStreak(profile, '2026-12-05');
    expect(next.streak).toBe(1);
    expect(next.bestStreak).toBe(5);
  });

  it('prevents negative currency purchases', () => {
    const profile = { ...EMPTY_PROFILE(), dewDrops: 10 };
    expect(() => purchaseItem(profile, 'koi-pond')).toThrow();
  });
});
