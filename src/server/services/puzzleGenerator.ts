import type { Puzzle, PuzzleTemplate } from '../../shared/types';
import { PUZZLE_TEMPLATES } from './puzzleTemplates';
import { validateAllTemplates } from './puzzleValidator';

validateAllTemplates(PUZZLE_TEMPLATES);

function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) result = Math.imul(result ^ value.charCodeAt(index), 16777619);
  return result >>> 0;
}

export function dayKeyFor(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function templateForDay(dayKey: string): PuzzleTemplate {
  const ordered = [...PUZZLE_TEMPLATES].sort((a, b) => hash(`tiny-wild-v1-${dayKey}-${a.id}`) - hash(`tiny-wild-v1-${dayKey}-${b.id}`));
  const previous = dayKeyFor(new Date(`${dayKey}T00:00:00.000Z`)) === dayKey ? dayKeyFor(new Date(Date.parse(`${dayKey}T00:00:00.000Z`) - 86_400_000)) : '';
  const previousTemplate = [...PUZZLE_TEMPLATES].sort((a, b) => hash(`tiny-wild-v1-${previous}-${a.id}`) - hash(`tiny-wild-v1-${previous}-${b.id}`))[0];
  return ordered.find((template) => template.id !== previousTemplate?.id) ?? ordered[0];
}

export function puzzleForDay(dayKey: string): Puzzle {
  const template = templateForDay(dayKey);
  const next = new Date(`${dayKey}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return { ...template, dayKey, nextResetAtUtc: next.toISOString() };
}
