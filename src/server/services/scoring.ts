import { SPECIES_META } from '../../shared/constants';
import { isEnvironmentInteraction, isOrganismPair, isPredatorConflict, neighbors, placementMap } from '../../shared/gameRules';
import type { Evaluation, Placement, PuzzleTemplate, Species } from '../../shared/types';

export function evaluatePuzzle(template: PuzzleTemplate, placements: Placement[]): Evaluation {
  const byCell = placementMap(placements);
  const cards = new Map(template.cards.map((card) => [card.id, card]));
  const interactions: Evaluation['interactions'] = [];
  const cellFeedback: Evaluation['cellFeedback'] = {};
  let compatibleCount = 0;
  const thriving = new Set<Species>();

  for (const placement of placements) {
    const card = cards.get(placement.cardId);
    if (!card) continue;
    const habitat = template.habitats[placement.cell];
    const meta = SPECIES_META[card.species];
    cellFeedback[placement.cell] = [];
    if (habitat === meta.habitat) {
      compatibleCount += 1;
      thriving.add(card.species);
      cellFeedback[placement.cell].push(`Perfect habitat for ${card.species}.`);
    } else {
      cellFeedback[placement.cell].push(`${card.species} prefers ${meta.habitat}.`);
    }
  }

  let organismInteractions = 0;
  let environmentInteractions = 0;
  let predatorConflicts = 0;
  for (const placement of placements) {
    const source = cards.get(placement.cardId);
    if (!source) continue;
    let environmentCounted = false;
    for (const neighbor of neighbors(placement.cell)) {
      const target = byCell.get(neighbor);
      if (!target) {
        if (!environmentCounted && isEnvironmentInteraction(source.species, template.habitats[neighbor])) {
          environmentCounted = true;
          environmentInteractions += 1;
          interactions.push({ kind: 'environment', cells: [placement.cell, neighbor], label: `${source.species} finds nearby water`, points: 1 });
        }
        continue;
      }
      if (placement.cell > neighbor) continue;
      const other = cards.get(target.cardId);
      if (!other) continue;
      if (isPredatorConflict(source.species, other.species)) {
        predatorConflicts += 1;
        interactions.push({ kind: 'conflict', cells: [placement.cell, neighbor], label: 'Foxes compete for the same territory', points: -1 });
      } else if (isOrganismPair(source.species, other.species)) {
        organismInteractions += 1;
        interactions.push({ kind: 'organism', cells: [placement.cell, neighbor], label: `${source.species} and ${other.species} support each other`, points: 1 });
      }
    }
  }

  const netSynergies = Math.max(0, organismInteractions + environmentInteractions - predatorConflicts);
  if (template.targetSynergies <= 0) throw new Error('Invalid synergy target');
  const actualCounts = { Forest: 0, Meadow: 0, Water: 0, Shore: 0 };
  for (const placement of placements) actualCounts[template.habitats[placement.cell]] += 1;
  const populationError = (Object.keys(actualCounts) as Array<keyof typeof actualCounts>)
    .reduce((sum, habitat) => sum + Math.abs(actualCounts[habitat] - template.targetHabitatCounts[habitat]), 0);
  const distinctSpecies = new Set(template.cards.map((card) => card.species)).size;
  const breakdown = {
    habitat: Math.round((30 * compatibleCount) / 8),
    synergies: Math.round(30 * Math.min(netSynergies / template.targetSynergies, 1)),
    biodiversity: Math.round((20 * thriving.size) / distinctSpecies),
    population: Math.round(20 * Math.max(0, 1 - populationError / 16)),
  };
  const totalScore = Math.max(0, Math.min(100, breakdown.habitat + breakdown.synergies + breakdown.biodiversity + breakdown.population));
  const suggestions: string[] = [];
  if (breakdown.habitat < 30) suggestions.push('Move organisms toward their preferred habitats.');
  if (breakdown.synergies < 30) suggestions.push('Place helpful neighbors together and separate competing foxes.');
  if (breakdown.biodiversity < 20) suggestions.push('Help every species find at least one thriving home.');
  if (breakdown.population < 20) suggestions.push('Balance your placements across the habitat types.');
  return { totalScore, breakdown, compatibleCount, thrivingSpecies: [...thriving], interactions, suggestions, cellFeedback };
}
