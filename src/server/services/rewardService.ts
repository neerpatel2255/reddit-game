import { ISLAND_ITEMS } from '../../shared/constants';
import type { Evaluation, PlayerProfile } from '../../shared/types';

export function scoreBonus(score: number): number {
  if (score === 100) return 20;
  if (score >= 90) return 15;
  if (score >= 80) return 10;
  if (score >= 70) return 5;
  return 0;
}

export function weekKey(dayKey: string): string {
  const date = new Date(`${dayKey}T00:00:00Z`);
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((date.getTime() - start.getTime()) / 86400000) + start.getUTCDay() + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function rewardForSubmission(evaluation: Evaluation, profile: PlayerProfile, dayKey: string): number {
  const weekly = profile.lastWeeklyBonusWeek === weekKey(dayKey) ? 0 : 10;
  return 10 + scoreBonus(evaluation.totalScore) + weekly;
}

export function purchaseItem(profile: PlayerProfile, itemId: string): PlayerProfile {
  const item = ISLAND_ITEMS.find((entry) => entry.id === itemId);
  if (!item) throw new Error('Unknown island item');
  if (profile.unlockedItems.includes(itemId)) throw new Error('Item already unlocked');
  if (profile.dewDrops < item.cost) throw new Error('Not enough Dew Drops');
  return { ...profile, dewDrops: profile.dewDrops - item.cost, unlockedItems: [...profile.unlockedItems, itemId] };
}

export function equipItem(profile: PlayerProfile, itemId: string): PlayerProfile {
  if (!profile.unlockedItems.includes(itemId)) throw new Error('Item is not unlocked');
  return { ...profile, equippedItems: profile.equippedItems.includes(itemId) ? profile.equippedItems.filter((id) => id !== itemId) : [...profile.equippedItems, itemId] };
}
