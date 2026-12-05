import { deriveTargetHabitatCounts } from '../../shared/gameRules';
import type { PuzzleTemplate } from '../../shared/types';
import { evaluatePuzzle } from './scoring';

export function validatePuzzleTemplate(template: PuzzleTemplate): void {
  if (template.habitats.length !== 16) throw new Error(`${template.id}: expected 16 cells`);
  if (new Set(template.habitats).size !== 4) throw new Error(`${template.id}: all habitats required`);
  if (template.cards.length !== 8) throw new Error(`${template.id}: expected 8 cards`);
  if (new Set(template.cards.map((card) => card.species)).size < 4) throw new Error(`${template.id}: expected 4 species`);
  const derived = deriveTargetHabitatCounts(template.cards);
  if (JSON.stringify(derived) !== JSON.stringify(template.targetHabitatCounts)) throw new Error(`${template.id}: target counts mismatch`);
  const reference = evaluatePuzzle(template, template.referencePlacements);
  if (reference.totalScore !== 100) throw new Error(`${template.id}: reference does not reach 100`);
  if (template.targetSynergies <= 0) throw new Error(`${template.id}: invalid synergy target`);
}

export function validateAllTemplates(templates: PuzzleTemplate[]): void {
  templates.forEach(validatePuzzleTemplate);
}
