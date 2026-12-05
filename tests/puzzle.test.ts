import { describe, expect, it } from 'vitest';
import { dayKeyFor, puzzleForDay, templateForDay } from '../src/server/services/puzzleGenerator';
import { PUZZLE_TEMPLATES } from '../src/server/services/puzzleTemplates';

describe('daily puzzles', () => {
  it('is deterministic', () => expect(puzzleForDay('2026-12-05')).toEqual(puzzleForDay('2026-12-05')));
  it('changes without immediately repeating', () => {
    const first = templateForDay('2026-12-05').id;
    const second = templateForDay('2026-12-06').id;
    expect(second).not.toBe(first);
  });
  it('has validated template shape', () => {
    expect(PUZZLE_TEMPLATES).toHaveLength(14);
    for (const template of PUZZLE_TEMPLATES) {
      expect(template.habitats).toHaveLength(16);
      expect(template.cards).toHaveLength(8);
      expect(template.targetSynergies).toBeGreaterThan(0);
    }
  });
  it('uses UTC day keys', () => expect(dayKeyFor(new Date('2026-12-05T23:59:00Z'))).toBe('2026-12-05'));
});
