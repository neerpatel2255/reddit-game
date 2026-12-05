# TINY WILD: The Daily Ecosystem Challenge — Implementation Plan

## Goal and frozen scope
Build **TINY WILD**, a polished daily ecosystem strategy puzzle inside a Reddit Devvit Web Interactive Post. Players solve the same deterministic challenge each UTC day, receive an authoritative ecosystem score, earn Dew Drops and streak progress, and grow a cosmetic personal island.

The first release is intentionally frozen to the smallest complete experience:

- **P0**: Devvit Interactive Post, 4×4 board, ecosystem simulation, deterministic scoring, curated daily puzzles, server-side submission and validation.
- **P1**: Dew Drops, streaks, achievements, and Personal Island progression.
- **P2**: Subreddit community missions, daily leaderboard, advanced animations, and cosmetic shop expansion.

Do not add additional animals, procedural generation, automatic daily post creation, competitive purchases, or extra progression systems until the P0/P1 path is complete and tested.

The repository is currently empty, so implementation begins with project scaffolding and SDK/version discovery. The implementer must inspect the installed Node/npm/Devvit versions and the official React Devvit template before choosing exact package versions or build commands; do not claim a version or successful playtest without running it.

---

## Verified platform constraints to preserve

- Use `devvit.json`, not `devvit.yaml`; Devvit 0.15 documentation recommends migration to JSON.
- Use Devvit Web's client/server split. Client calls only this app's `/api/*` endpoints.
- Configure the post webview and server bundle separately. The server bundle must be **CommonJS**; ESM is not supported by the Devvit Web runtime.
- Include a root `index.html`; Vite must emit `dist/client/index.html`, matching `devvit.json`.
- Use Redis only through the supported installed Devvit SDK API. Verify transaction method signatures against installed type definitions before implementation.
- Redis is isolated per subreddit installation. Community features are subreddit-scoped, not global Reddit-wide.
- Redis constraints to design around: unpublished-app storage quota, 20 concurrent transaction blocks, five-second transaction timeout, no pipelining, and no key listing. Daily records need bounded retention/TTL; permanent player progression must remain separate.
- Prefer a moderator menu action to create the demo post for the first submission. If an `onAppInstall` trigger is added later, its handler must be idempotent because trigger delivery may repeat.
- Use `devvit playtest` against a real test subreddit for server/Redis/authentication behavior; local browser-only testing cannot prove those capabilities.

---

## Project structure and build outputs

```text
tiny-wild/
├── devvit.json
├── index.html                         # required Vite entry
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
├── src/
│   ├── client/
│   │   ├── components/
│   │   │   ├── GameBoard.tsx
│   │   │   ├── TileSelector.tsx
│   │   │   ├── ScoreCard.tsx
│   │   │   ├── EcosystemAnimation.tsx
│   │   │   ├── CommunityProgress.tsx
│   │   │   ├── LeaderboardModal.tsx
│   │   │   ├── IslandView.tsx
│   │   │   └── RewardChest.tsx
│   │   ├── pages/ (Home.tsx, Game.tsx, Results.tsx, Island.tsx)
│   │   ├── hooks/ (usePuzzle.ts, usePlayer.ts)
│   │   ├── styles/index.css
│   │   └── main.tsx
│   ├── server/
│   │   ├── index.ts
│   │   ├── routes/ (puzzle.ts, submit.ts, player.ts, rewards.ts, community.ts, leaderboard.ts)
│   │   └── services/ (scoring.ts, puzzleGenerator.ts, puzzleValidator.ts, puzzleTemplates.ts, streakService.ts, rewardService.ts, redisService.ts)
│   └── shared/ (types.ts, constants.ts, gameRules.ts)
└── tests/ (scoring.test.ts, puzzle.test.ts, rewards.test.ts, streak.test.ts, backend.test.ts)
```

`vite.config.ts` must emit the client to `dist/client` and preserve `index.html`. Add a separate server bundling step (using the template's verified supported tool, such as the installed esbuild/Vite server configuration) that emits `dist/server/index.cjs` or `index.js` as CommonJS. `devvit.json` must reference the exact generated names, not assumed names. Add `typecheck`, `test`, `build`, and `dev` scripts only after verifying them against the installed template/CLI.

`devvit.json` must include the official schema, a valid lowercase app name, the post default entrypoint (`index.html`, tall height), the server directory/entry, Redis permission, and the moderator menu endpoint for demo-post creation. Request no unnecessary permissions.

---

## Exact game model and scoring contract

### Board and cards

- 4×4 grid, cells indexed `0..15`.
- Every cell has one fixed habitat: `Forest`, `Meadow`, `Water`, or `Shore`.
- Exactly eight organism card instances per puzzle; each instance has a unique card ID, even when species repeat.
- Each card is placed once in a distinct cell; exactly eight cells remain empty.
- Orthogonal adjacency only: up, down, left, right.
- Every puzzle contains at least four distinct species so biodiversity is meaningful.

Species and preferred habitat:

| Species | Preferred habitat |
|---|---|
| Tree | Forest |
| Flower | Meadow |
| Bee | Meadow |
| Frog | Shore |
| Fox | Forest |
| Fish | Water |

### Interaction classes and counting rules

Keep organism-to-organism and organism-to-environment interactions as separate scored categories within the single synergy count:

- Tree ↔ adjacent Fox, Frog, or Bee: one organism interaction per adjacent pair.
- Flower ↔ adjacent Bee: one organism interaction per adjacent pair.
- Bee ↔ adjacent Flower or Tree: the same undirected pair, not an additional reverse count.
- Frog ↔ adjacent Fish or Bee: one organism interaction per adjacent pair.
- Fox ↔ adjacent Frog or Fish: one organism interaction per adjacent pair.
- Fish ↔ adjacent Frog or Fish: one organism interaction per adjacent pair.
- Adjacent Fox–Fox is one predator conflict per adjacent pair.
- Frog next to a Water-habitat cell produces one environment interaction for that Frog card if it borders at least one Water cell.
- Fish next to a Water-habitat cell produces one environment interaction for that Fish card if it borders at least one Water cell.

An organism pair and an environment interaction **may both count** when they are caused by the same neighboring cell, because they are different interaction classes. Each organism-to-environment interaction is capped at once per organism card. Iterate each organism pair once using a canonical cell-pair ordering; never count a pair twice. `netSynergies = max(0, organismInteractions + environmentInteractions - predatorConflicts)`.

### Mathematical scoring formulas

The server is the only authority for these calculations. Return integer category scores, total score, full per-cell feedback, positive interactions, negative interactions, and actionable suggestions.

1. **Habitat compatibility (0–30)**
   - `compatibleCount` = placed cards whose cell habitat equals the species preferred habitat.
   - `habitatScore = round(30 * compatibleCount / 8)`.

2. **Ecosystem synergies (0–30)**
   - `netSynergies = max(0, organismInteractions + environmentInteractions - predatorConflicts)`.
   - `targetSynergies` is never hand-entered. It is calculated from the template's verified reference solution and validated as `> 0`; otherwise template validation fails with `Invalid synergy target`.
   - `synergyScore = round(30 * min(netSynergies / targetSynergies, 1))`.

3. **Biodiversity (0–20)**
   - `distinctSpeciesInPuzzle` = number of unique species in the eight-card hand.
   - A species is thriving if at least one placed card of that species occupies its preferred habitat.
   - `biodiversityScore = round(20 * thrivingSpeciesCount / distinctSpeciesInPuzzle)`.

4. **Population balance (0–20)**
   - `targetHabitatCounts` is derived automatically from the eight cards' preferred habitats. For example, 3 Forest-preferred cards, 2 Meadow, 2 Water, and 1 Shore produce `{ Forest: 3, Meadow: 2, Water: 2, Shore: 1 }`.
   - The validator rejects any manually supplied target distribution that differs from this derived distribution.
   - `actual[h]` = number of placed cards in cells of habitat `h`; empty cells contribute zero.
   - `populationError = Σ_h abs(actual[h] - targetHabitatCounts[h])` (0–16).
   - `populationScore = round(20 * max(0, 1 - populationError / 16))`.

5. **Total**
   - `totalScore = habitatScore + synergyScore + biodiversityScore + populationScore`, clamped to integer `0..100`.
   - Because target habitat counts come from preferred habitats and the reference solution is verified, a valid template can reach 100/100.

The UI must not reveal the final result before submission, but may show placement hints, habitat compatibility, and ecosystem tips explaining why an organism benefits or conflicts.

---

## Curated daily puzzle templates and validation

Start with **14 carefully designed templates**, not unconstrained procedural generation. Each template must contain:

- Exactly 16 cells with all four habitats represented.
- Exactly eight valid card instances and at least four distinct species.
- Derived target habitat counts summing to eight.
- A verified reference solution that reaches 100/100.
- A `targetSynergies` value computed from that reference solution and greater than zero.
- A meaningful difficulty check (for example, random-placement median below the reference score and a bounded solver search).

Daily selection:

- `dayKey = new Date().toISOString().slice(0, 10)`.
- Versioned seed: `tiny-wild-v1-${dayKey}`.
- Deterministically shuffle the 14 template IDs from the seed.
- Select the first candidate that is not yesterday's template; if the first candidate repeats yesterday, advance deterministically through the shuffled sequence.
- Return the same selected template to every player for that UTC day.
- Test determinism and no immediate repetition over at least 60 simulated consecutive UTC dates.

`puzzleValidator.ts` runs at test/build time and rejects invalid templates before they can be served. It checks board shape, habitat coverage, card validity, distinct-species minimum, derived target counts, reference score, positive calculated synergy target, solvability, and difficulty.

---

## Server API and authentication

Use only the authenticated server context (`context.userId` from the installed `@devvit/web/server` API). Never accept a user ID from request JSON, query parameters, or local storage.

Guest support:

- Guests may fetch puzzles, play, submit for an unsaved evaluation, and see the result.
- A guest submission returns the authoritative evaluation with `saved: false` and `requiresLogin: true`; it does not mutate Redis.
- Preserve the guest draft/result under a post-scoped local-storage key before calling the verified Devvit login prompt. On reload, restore it and offer sign-in to save. Treat all local/share data as untrusted.
- Logged-in users may save streaks, rewards, island progression, community contribution, and leaderboard entries.

Endpoints:

- `GET /api/puzzle`: UTC day key, reset countdown timestamp, puzzle ID, grid habitats, cards, derived target counts, and logged-in user's submission status/result.
- `POST /api/submit`: strict placement validation, server scoring, idempotent persistence/rewards, and evaluation response. Never trust client score, user ID, puzzle ID, or date; resolve the current puzzle from server time and identity.
- `GET /api/player`: current streak, best streak, total challenges, personal best/lifetime best, Dew Drops, unlocked/equipped decorations, achievements, and island level; guest defaults when logged out.
- `GET /api/community`: today's unique participants/average health and independent mission progress/unlock state.
- `GET /api/leaderboard`: optional P2 enhancement; top 10 daily rank/username/score/perfect indicator and current user's rank when authenticated.
- `POST /api/rewards/purchase`: server-side item catalog lookup, ownership check, balance check, and atomic deduction.
- `POST /api/rewards/equip`: authenticated ownership validation and cosmetic equip/remove.

---

## Redis model, expiration, and failure handling

Use stable permanent keys for progression and bounded per-day keys for temporary data:

- `players:{userId}`: permanent player profile/progression.
- `usernames`: hash of `userId -> display name` for leaderboard reads.
- `daily:{date}:submission:{userId}`: individual JSON submission record, including score breakdown, placements, reward grant, and timestamp.
- `daily:{date}:leaderboard`: sorted set of user IDs by score.
- `daily:{date}:community`: hash containing `uniquePlayers`, `totalScore`, and any bounded daily aggregates.
- `community:totalCompletedChallenges`: permanent/cumulative counter, updated only after a valid unique submission.
- `community:mission:rainforest-001` (and future IDs): independent hash containing mission target, progress, unlock status, and reward metadata. Never use one shared counter as the identity of every mission.

Apply a documented expiration policy to daily submission keys, daily leaderboards, and daily community hashes (for example, retain only the hackathon/recent-history window). Do not expire player profiles or unlocked progression. Keep leaderboard reads bounded to top 10 and clean old daily data predictably.

### Race-safe submission transaction

For a logged-in `POST /api/submit`:

1. Resolve server UTC day, puzzle, authenticated user, and validated authoritative evaluation before writing.
2. Watch the individual `daily:{date}:submission:{userId}` key and `players:{userId}`; read both through the transaction client.
3. If the submission key exists, unwatch before returning the stored result. Do not award or increment anything again.
4. Calculate the new streak, reward grant, achievement unlocks, and profile deterministically from the existing profile and evaluation.
5. Start `MULTI` and queue the submission record, profile update, leaderboard `zAdd`, daily community increments, cumulative challenge increment, and the relevant mission progress update.
6. Execute and verify the result. A null/conflict result retries a bounded number of times with backoff; it never blindly re-awards.
7. Before `exec`, every early exit/error calls `unwatch` or `discard`. Respect the 20 concurrent transaction limit and five-second timeout.
8. The purchase route uses the same watch/read/check/multi/exec pattern on the player profile so concurrent purchases cannot double-spend, buy duplicates, or produce negative currency.

If Redis is unavailable, over quota, or a transaction exhausts retries:

- Return the calculated score and breakdown so the play session is not lost.
- Return `saved: false`, a clear non-fatal save error, and a retryable submission state.
- Retry safely using the same daily submission key; if a prior transaction actually committed, the retry returns that stored record instead of awarding again.
- Keep read-only puzzle/results behavior working where possible. Never claim rewards or persistence succeeded when it did not.

---

## Rewards, streaks, achievements, and island

### Dew Drops

- Completion: `+10`.
- Highest applicable score bonus only: 70–79 `+5`; 80–89 `+10`; 90–99 `+15`; 100 `+20`.
- First completed challenge of an ISO UTC week: `+10`, tracked by week key and awarded once.
- One daily grant per user/day; no negative balance; all catalog prices and ownership checks are server-side.

### Streaks

- First completion: 1.
- Previous UTC day: increment.
- Missed day: reset to 1.
- Same-day duplicate: no change because submission is idempotent.
- Best streak and unlocked achievements never decrease.

### Achievements

Implement First Seed, Pollinator (successful Bee–Flower interaction), Forest Guardian (seven-day streak), Wildlife Expert (>90), Nature Champion (30 completions), and Perfect Ecosystem (100/100). Award each achievement once inside the same atomic submission update.

### Personal Island

Make the island a P1 retention feature, but keep it cosmetic and lightweight until the core game is complete. Include unlocked/equipped decorations (flowers, trees, koi pond, cabin, butterflies, waterfall, special animals, rainforest environment), Dew Drops balance, personal best, and achievement showcase. Purchases never affect scoring or leaderboard rank.

---

## Frontend experience and visual quality

Use CSS Grid, responsive layout, natural typography, warm cream/deep forest/water-blue/flower-pink palette, rounded cards, subtle shadows, and clear visual hierarchy. Do not build an admin dashboard or static mockup.

- **Home**: TINY WILD identity, challenge number/date, UTC countdown, streak, short onboarding, `ENTER THE ISLAND`, `VISIT MY ISLAND`.
- **Gameplay**: labeled 4×4 habitats, eight selectable cards, tap-to-select/tap-to-place, placement replacement/removal, hints/tips, validation, and `RESTORE ECOSYSTEM`. Add desktop drag-and-drop only after tap flow works.
- **Results**: restoration animation, large score, four-category breakdown, positive/negative interactions, suggestions, Dew Drops, achievements, streak, community progress, personal best, and optional leaderboard/share actions.
- **Island**: personal miniature island, decoration showcase, shop/equip/remove, achievements, and balance.

Support mobile/desktop Reddit clients, keyboard navigation and focus states, accessible contrast/labels, reduced motion, and a viewport-fitting layout with no unnecessary scrolling. Animations (swaying trees, shimmering water, blooming flowers, flying bees, reward chest) are progressive enhancements and must not block interaction.

---

## Implementation phases and verification gates

1. **Recon and scaffold**: inspect repository, Node/npm/Devvit versions, official template and installed type definitions; create `index.html`, package/build configuration, `devvit.json`, and minimal client/server health route.
2. **Game contract first**: add shared types/rules, organism interaction evaluator, exact scoring engine, and unit tests before UI.
3. **Curated puzzles**: implement 14 templates, reference solutions, deterministic no-repeat selector, validator, and 60-day tests.
4. **P0 client**: implement Home/Game/Results and tap placement with loading/error/guest states.
5. **P0 server**: implement puzzle and submit routes, strict body validation, authenticated context, authoritative scoring, and Redis idempotency/failure paths.
6. **P1 progression**: implement streaks, Dew Drops, achievements, player route, and Personal Island state.
7. **P2 community**: implement independent missions, community route, bounded daily leaderboard route, and optional UI.
8. **Polish/accessibility**: visual system, responsive behavior, tips, reduced motion, animation and keyboard/contrast audit.
9. **Verification**: run relevant tests after each phase; then run `npm run typecheck`, `npm test`, `npm run build`, inspect output paths/CommonJS format, and run actual `devvit playtest` in a test subreddit.
10. **Submission readiness**: update README with installation, local commands, playtest, upload/submission instructions, architecture, known limitations, and only report results that were actually executed.

### Required automated coverage

- Scoring: all category formulas, 0/100 bounds, pair/environment deduplication, simultaneous interaction classes, predator conflicts, biodiversity, derived population counts, empty cells.
- Puzzle: template validity, four-habitat coverage, four-species minimum, deterministic selection, no immediate repetition, reference 100/100, difficulty, 60 simulated dates.
- Rewards/streaks: highest-tier-only bonus, weekly boundary, first/consecutive/missed/same-day behavior, duplicate grants, nonnegative currency, duplicate purchase.
- Backend: guest evaluation, authenticated identity source, malformed placements, client score/user/date tampering, Redis conflict retry, committed-then-retried submission, Redis failure response, and concurrent purchase/submission idempotency.

### Final report must include

Implemented features, project structure, exact commands run, typecheck/test/build/playtest results, known limitations, remaining tasks, local development commands, Reddit test commands, and deployment/submission instructions. Do not describe a standalone website as a successful Reddit Interactive Post, and do not claim playtest/deployment success without evidence.
