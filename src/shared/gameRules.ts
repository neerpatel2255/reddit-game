import { SPECIES_META } from './constants';
import type { Habitat, OrganismCard, Placement, Species } from './types';

export const ORGANISM_PAIRS: Partial<Record<Species, Species[]>> = {
  Tree: ['Fox', 'Frog', 'Bee'],
  Flower: ['Bee'],
  Frog: ['Fish', 'Bee'],
  Fox: ['Frog', 'Fish'],
  Fish: ['Frog', 'Fish'],
};

export const preferredHabitatCounts = (cards: OrganismCard[]): Record<Habitat, number> => {
  const counts: Record<Habitat, number> = { Forest: 0, Meadow: 0, Water: 0, Shore: 0 };
  for (const card of cards) counts[SPECIES_META[card.species].habitat] += 1;
  return counts;
};

export const neighbors = (cell: number): number[] => {
  const row = Math.floor(cell / 4);
  const column = cell % 4;
  return [
    row > 0 ? cell - 4 : -1,
    row < 3 ? cell + 4 : -1,
    column > 0 ? cell - 1 : -1,
    column < 3 ? cell + 1 : -1,
  ].filter((value) => value >= 0);
};

export const isOrganismPair = (left: Species, right: Species): boolean =>
  ORGANISM_PAIRS[left]?.includes(right) === true || ORGANISM_PAIRS[right]?.includes(left) === true;

export const isPredatorConflict = (left: Species, right: Species): boolean => left === 'Fox' && right === 'Fox';

export const isEnvironmentInteraction = (species: Species, habitat: Habitat): boolean =>
  (species === 'Frog' || species === 'Fish') && habitat === 'Water';

export const deriveTargetHabitatCounts = preferredHabitatCounts;

export const placementMap = (placements: Placement[]): Map<number, Placement> =>
  new Map(placements.map((placement) => [placement.cell, placement]));
