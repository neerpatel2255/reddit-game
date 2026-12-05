import { describe, expect, it } from 'vitest';
import { PUZZLE_TEMPLATES } from '../src/server/services/puzzleTemplates';
import { evaluatePuzzle } from '../src/server/services/scoring';

describe('ecosystem scoring', () => {
  it('scores every reference solution at 100', () => {
    for (const template of PUZZLE_TEMPLATES) expect(evaluatePuzzle(template, template.referencePlacements).totalScore).toBe(100);
  });

  it('does not double count interactions', () => {
    const template = PUZZLE_TEMPLATES[0];
    const result = evaluatePuzzle(template, template.referencePlacements);
    const pairKeys = result.interactions.filter((interaction) => interaction.kind === 'organism').map((interaction) => interaction.cells.join('-'));
    expect(new Set(pairKeys).size).toBe(pairKeys.length);
  });

  it('keeps scores within bounds for a poor placement', () => {
    const template = PUZZLE_TEMPLATES[0];
    const placements = template.cards.map((card, index) => ({ cardId: card.id, cell: 15 - index }));
    const result = evaluatePuzzle(template, placements);
    expect(result.totalScore).toBeGreaterThanOrEqual(0);
    expect(result.totalScore).toBeLessThanOrEqual(100);
  });
});
