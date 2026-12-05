import { redis } from '@devvit/redis';
import { EMPTY_PROFILE } from '../../shared/constants';
import type { Evaluation, Placement, PlayerProfile, SubmissionRecord } from '../../shared/types';
import { rewardForSubmission, weekKey } from './rewardService';
import { updateStreak } from './streakService';

const RETRIES = 3;
const dailyKey = (dayKey: string, suffix: string) => `daily:${dayKey}:${suffix}`;
const playerKey = (userId: string) => `players:${userId}`;

export async function readProfile(userId: string): Promise<PlayerProfile> {
  const raw = await redis.get(playerKey(userId));
  return raw ? { ...EMPTY_PROFILE(), ...JSON.parse(raw) } : EMPTY_PROFILE();
}

export async function readSubmission(dayKey: string, userId: string): Promise<SubmissionRecord | undefined> {
  const raw = await redis.get(dailyKey(dayKey, `submission:${userId}`));
  return raw ? JSON.parse(raw) : undefined;
}

export async function saveSubmission(dayKey: string, userId: string, evaluation: Evaluation, placements: Placement[], username?: string): Promise<{ record: SubmissionRecord; profile: PlayerProfile; saved: boolean; alreadySubmitted: boolean }> {
  const submissionKey = dailyKey(dayKey, `submission:${userId}`);
  const profileKey = playerKey(userId);
  for (let attempt = 0; attempt < RETRIES; attempt += 1) {
    const txn = await redis.watch(submissionKey, profileKey);
    try {
      const existing = await redis.get(submissionKey);
      if (existing) {
        await txn.unwatch();
        return { record: JSON.parse(existing), profile: await readProfile(userId), saved: true, alreadySubmitted: true };
      }
      const profileRaw = await redis.get(profileKey);
      const current = profileRaw ? { ...EMPTY_PROFILE(), ...JSON.parse(profileRaw) } : EMPTY_PROFILE();
      const next = updateStreak(current, dayKey);
      const rewards = rewardForSubmission(evaluation, current, dayKey);
      const achievements = new Set(next.achievements);
      if (next.totalChallenges === 0) achievements.add('first_seed');
      if (evaluation.interactions.some((interaction) => interaction.label.includes('Flower') && interaction.label.includes('Bee'))) achievements.add('pollinator');
      if (evaluation.totalScore > 90) achievements.add('wildlife_expert');
      if (evaluation.totalScore === 100) achievements.add('perfect_ecosystem');
      if (next.streak >= 7) achievements.add('forest_guardian');
      const profile: PlayerProfile = {
        ...next,
        lastWeeklyBonusWeek: weekKey(dayKey),
        lifetimeBest: Math.max(next.lifetimeBest, evaluation.totalScore),
        totalChallenges: next.totalChallenges + 1,
        dewDrops: next.dewDrops + rewards,
        achievements: [...achievements],
        islandLevel: Math.max(next.islandLevel, Math.floor((next.totalChallenges + 1) / 5) + 1),
      };
      const record: SubmissionRecord = { score: evaluation, placements, rewardsGranted: rewards, submittedAt: new Date().toISOString() };
      await txn.multi();
      await txn.set(submissionKey, JSON.stringify(record));
      await txn.expire(submissionKey, 60 * 60 * 24 * 45);
      await txn.set(profileKey, JSON.stringify(profile));
      await txn.zAdd(dailyKey(dayKey, 'leaderboard'), { member: userId, score: evaluation.totalScore });
      await txn.hIncrBy(dailyKey(dayKey, 'community'), 'uniquePlayers', 1);
      await txn.hIncrBy(dailyKey(dayKey, 'community'), 'totalScore', evaluation.totalScore);
      await txn.expire(dailyKey(dayKey, 'leaderboard'), 60 * 60 * 24 * 45);
      await txn.expire(dailyKey(dayKey, 'community'), 60 * 60 * 24 * 45);
      await txn.incrBy('community:totalCompletedChallenges', 1);
      await txn.hSet('community:mission:rainforest-001', { progress: String(profile.totalChallenges), target: '1000', unlocked: profile.totalChallenges >= 1000 ? 'true' : 'false' });
      if (username) await txn.hSet('usernames', { [userId]: username });
      const result = await txn.exec();
      if (result !== null) return { record, profile, saved: true, alreadySubmitted: false };
    } catch (error) {
      try { await txn.discard(); } catch { await txn.unwatch(); }
      if (attempt === RETRIES - 1) throw error;
    }
  }
  throw new Error('Submission conflicted; please retry');
}

export async function readCommunity(dayKey: string) {
  const data = await redis.hGetAll(dailyKey(dayKey, 'community'));
  const total = Number(data.totalScore ?? 0);
  const uniquePlayers = Number(data.uniquePlayers ?? 0);
  return { uniquePlayers, totalScore: total, averageHealth: uniquePlayers ? Math.round(total / uniquePlayers) : 0 };
}

export async function readLeaderboard(dayKey: string) {
  const entries = await redis.zRange(dailyKey(dayKey, 'leaderboard'), 0, 9, { by: 'score', reverse: true });
  return Promise.all(entries.map(async (entry, index) => ({ rank: index + 1, username: (await redis.hGet('usernames', entry.member)) ?? 'Wild Keeper', score: entry.score, isPerfect: entry.score === 100 })));
}
