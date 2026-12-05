import { context, createServer, redis } from '@devvit/web/server';
import { puzzleForDay, dayKeyFor } from './services/puzzleGenerator';
import { evaluatePuzzle } from './services/scoring';
import { readCommunity, readLeaderboard, readProfile, readSubmission, saveSubmission } from './services/redisService';
import { equipItem, purchaseItem } from './services/rewardService';
import { EMPTY_PROFILE } from '../shared/constants';
import type { Placement } from '../shared/types';

const json = (res: any, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify(body));
};

async function body(req: any): Promise<any> {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

function userId(): string | undefined { return context.userId ?? undefined; }

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://tiny-wild.local');
    const dayKey = dayKeyFor();
    if (req.method === 'GET' && url.pathname === '/api/puzzle') {
      const puzzle = puzzleForDay(dayKey);
      const existing = userId() ? await readSubmission(dayKey, userId()!) : undefined;
      return json(res, 200, { ...puzzle, alreadySubmitted: Boolean(existing), previousResult: existing?.score });
    }
    if (req.method === 'GET' && url.pathname === '/api/player') {
      return json(res, 200, userId() ? await readProfile(userId()!) : EMPTY_PROFILE());
    }
    if (req.method === 'GET' && url.pathname === '/api/community') return json(res, 200, await readCommunity(dayKey));
    if (req.method === 'GET' && url.pathname === '/api/leaderboard') return json(res, 200, await readLeaderboard(dayKey));
    if (req.method === 'POST' && url.pathname === '/api/submit') {
      const input = await body(req);
      const puzzle = puzzleForDay(dayKey);
      const placements = input.placements as Placement[];
      if (!Array.isArray(placements) || placements.length !== 8 || new Set(placements.map((item) => item.cardId)).size !== 8 || new Set(placements.map((item) => item.cell)).size !== 8 || placements.some((item) => !puzzle.cards.some((card) => card.id === item.cardId) || !Number.isInteger(item.cell) || item.cell < 0 || item.cell > 15)) return json(res, 400, { error: 'Place each of the eight organisms in a unique valid cell.' });
      const evaluation = evaluatePuzzle(puzzle, placements);
      const id = userId();
      if (!id) return json(res, 200, { saved: false, requiresLogin: true, evaluation });
      const result = await saveSubmission(dayKey, id, evaluation, placements, context.username);
      return json(res, 200, { ...result, evaluation: result.record.score });
    }
    if (req.method === 'POST' && url.pathname === '/api/rewards/purchase') {
      const id = userId();
      if (!id) return json(res, 401, { error: 'Login required' });
      const input = await body(req);
      const profile = await readProfile(id);
      const next = purchaseItem(profile, String(input.itemId));
      await redis.set(`players:${id}`, JSON.stringify(next));
      return json(res, 200, next);
    }
    if (req.method === 'POST' && url.pathname === '/api/rewards/equip') {
      const id = userId();
      if (!id) return json(res, 401, { error: 'Login required' });
      const input = await body(req);
      const next = equipItem(await readProfile(id), String(input.itemId));
      await redis.set(`players:${id}`, JSON.stringify(next));
      return json(res, 200, next);
    }
    return json(res, 404, { error: 'Not found' });
  } catch (error) {
    return json(res, 500, { error: error instanceof Error ? error.message : 'Unexpected server error' });
  }
});

server.listen();
