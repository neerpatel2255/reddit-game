import type { Habitat, Species } from './types';

export const HABITATS: Habitat[] = ['Forest', 'Meadow', 'Water', 'Shore'];
export const SPECIES: Species[] = ['Tree', 'Flower', 'Bee', 'Frog', 'Fox', 'Fish'];

export const SPECIES_META: Record<Species, { emoji: string; habitat: Habitat; hint: string }> = {
  Tree: { emoji: '🌳', habitat: 'Forest', hint: 'Shelters nearby wildlife.' },
  Flower: { emoji: '🌸', habitat: 'Meadow', hint: 'Feeds bees through pollination.' },
  Bee: { emoji: '🐝', habitat: 'Meadow', hint: 'Pollinates flowers and nests near trees.' },
  Frog: { emoji: '🐸', habitat: 'Shore', hint: 'Thrives beside water and aquatic friends.' },
  Fox: { emoji: '🦊', habitat: 'Forest', hint: 'Needs prey, but dislikes crowded predators.' },
  Fish: { emoji: '🐟', habitat: 'Water', hint: 'Thrives in water beside aquatic friends.' },
};

export const EMPTY_PROFILE = (): import('./types').PlayerProfile => ({
  streak: 0,
  bestStreak: 0,
  lastPlayedDay: '',
  lastWeeklyBonusWeek: '',
  lifetimeBest: 0,
  totalChallenges: 0,
  dewDrops: 0,
  unlockedItems: ['seedling'],
  equippedItems: ['seedling'],
  achievements: [],
  islandLevel: 1,
});

export const ISLAND_ITEMS = [
  { id: 'seedling', name: 'First Seedling', emoji: '🌱', cost: 0 },
  { id: 'wildflowers', name: 'Wildflower Patch', emoji: '🌼', cost: 25 },
  { id: 'koi-pond', name: 'Koi Pond', emoji: '🪷', cost: 60 },
  { id: 'cabin', name: 'Woodland Cabin', emoji: '🛖', cost: 90 },
  { id: 'butterflies', name: 'Butterflies', emoji: '🦋', cost: 120 },
  { id: 'waterfall', name: 'Waterfall', emoji: '🌊', cost: 180 },
];
