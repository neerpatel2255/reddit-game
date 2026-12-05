import type { PlayerProfile } from '../../shared/types';

export function updateStreak(profile: PlayerProfile, dayKey: string): PlayerProfile {
  if (profile.lastPlayedDay === dayKey) return profile;
  const previous = new Date(`${dayKey}T00:00:00Z`);
  previous.setUTCDate(previous.getUTCDate() - 1);
  const streak = profile.lastPlayedDay === previous.toISOString().slice(0, 10) ? profile.streak + 1 : 1;
  return { ...profile, streak, bestStreak: Math.max(profile.bestStreak, streak), lastPlayedDay: dayKey };
}
