export type Habitat = 'Forest' | 'Meadow' | 'Water' | 'Shore';
export type Species = 'Tree' | 'Flower' | 'Bee' | 'Frog' | 'Fox' | 'Fish';

export interface OrganismCard {
  id: string;
  species: Species;
}

export interface PuzzleTemplate {
  id: string;
  habitats: Habitat[];
  cards: OrganismCard[];
  referencePlacements: Placement[];
  targetHabitatCounts: Record<Habitat, number>;
  targetSynergies: number;
}

export interface Placement {
  cardId: string;
  cell: number;
}

export interface Interaction {
  kind: 'organism' | 'environment' | 'conflict';
  cells: number[];
  label: string;
  points: number;
}

export interface ScoreBreakdown {
  habitat: number;
  synergies: number;
  biodiversity: number;
  population: number;
}

export interface Evaluation {
  totalScore: number;
  breakdown: ScoreBreakdown;
  compatibleCount: number;
  thrivingSpecies: Species[];
  interactions: Interaction[];
  suggestions: string[];
  cellFeedback: Record<number, string[]>;
}

export interface Puzzle extends PuzzleTemplate {
  dayKey: string;
  nextResetAtUtc: string;
}

export interface PlayerProfile {
  streak: number;
  bestStreak: number;
  lastPlayedDay: string;
  lastWeeklyBonusWeek: string;
  lifetimeBest: number;
  totalChallenges: number;
  dewDrops: number;
  unlockedItems: string[];
  equippedItems: string[];
  achievements: string[];
  islandLevel: number;
}

export interface SubmissionRecord {
  score: Evaluation;
  placements: Placement[];
  rewardsGranted: number;
  submittedAt: string;
}
