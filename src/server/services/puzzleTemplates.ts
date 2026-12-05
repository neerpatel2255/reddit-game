import { SPECIES_META } from '../../shared/constants';
import { isEnvironmentInteraction, isOrganismPair, isPredatorConflict, neighbors, preferredHabitatCounts } from '../../shared/gameRules';
import type { Habitat, OrganismCard, Placement, PuzzleTemplate } from '../../shared/types';

const cards: OrganismCard[] = [
  { id: 'tree-a', species: 'Tree' },
  { id: 'fox-a', species: 'Fox' },
  { id: 'flower-a', species: 'Flower' },
  { id: 'bee-a', species: 'Bee' },
  { id: 'frog-a', species: 'Frog' },
  { id: 'fish-a', species: 'Fish' },
  { id: 'fish-b', species: 'Fish' },
  { id: 'tree-b', species: 'Tree' },
];

const patterns: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7], [3, 2, 1, 0, 7, 6, 5, 4], [12, 8, 4, 0, 13, 9, 5, 1],
  [15, 11, 7, 3, 14, 10, 6, 2], [0, 4, 8, 12, 1, 5, 9, 13], [3, 7, 11, 15, 2, 6, 10, 14],
  [0, 1, 5, 6, 9, 10, 14, 15], [2, 3, 7, 6, 10, 11, 15, 14], [0, 4, 5, 9, 10, 14, 15, 11],
  [3, 7, 6, 10, 9, 13, 12, 8], [1, 2, 6, 5, 9, 10, 14, 13], [4, 5, 1, 2, 8, 9, 13, 14],
  [0, 4, 8, 9, 10, 11, 15, 14], [3, 7, 11, 10, 9, 8, 12, 13],
];

function templateFor(index: number, positions: number[]): PuzzleTemplate {
  const habitats: Habitat[] = Array(16).fill('Meadow');
  const placements: Placement[] = cards.map((card, cardIndex) => ({ cardId: card.id, cell: positions[cardIndex] }));
  placements.forEach(({ cardId, cell }) => {
    const card = cards.find((entry) => entry.id === cardId)!;
    habitats[cell] = SPECIES_META[card.species].habitat;
  });
  const missing: Habitat[] = ['Forest', 'Water', 'Shore'];
  let fillIndex = 0;
  for (let cell = 0; cell < habitats.length && fillIndex < missing.length; cell += 1) {
    if (!positions.includes(cell)) habitats[cell] = missing[fillIndex++];
  }
  const targetHabitatCounts = preferredHabitatCounts(cards);
  const byCell = new Map(placements.map((placement) => [placement.cell, cards.find((card) => card.id === placement.cardId)!]));
  let organismInteractions = 0;
  let environmentInteractions = 0;
  let conflicts = 0;
  for (const placement of placements) {
    let environmentCounted = false;
    for (const neighbor of neighbors(placement.cell)) {
      const other = byCell.get(neighbor);
      const card = cards.find((entry) => entry.id === placement.cardId)!;
      if (!other) {
        if (!environmentCounted && isEnvironmentInteraction(card.species, habitats[neighbor])) {
          environmentInteractions += 1;
          environmentCounted = true;
        }
      } else if (placement.cell < neighbor) {
        if (isPredatorConflict(card.species, other.species)) conflicts += 1;
        else if (isOrganismPair(card.species, other.species)) organismInteractions += 1;
      }
    }
  }
  const targetSynergies = organismInteractions + environmentInteractions - conflicts;
  if (targetSynergies <= 0) throw new Error(`Template ${index + 1} has no synergy target`);
  return { id: `tiny-wild-${String(index + 1).padStart(2, '0')}`, habitats, cards, referencePlacements: placements, targetHabitatCounts, targetSynergies };
}

export const PUZZLE_TEMPLATES: PuzzleTemplate[] = patterns.map((positions, index) => templateFor(index, positions));
