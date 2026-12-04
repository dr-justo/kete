/**
 * The computer's play: a plain look-ahead. It tries every legal move, every
 * answer to it and so on to a fixed depth, assumes both sides choose what is
 * best for them, and judges the positions it stops at by the seeds each side
 * holds. Nothing here is specific to a level except how far ahead it looks,
 * and the same position always gets the same move.
 */
import { FRONT, HOUSE, HOUSE_SEEDS, type Move, type Outcome, outcomes, type State } from "@/bao/rules";

const WIN = 1_000_000;

/** How a position looks to the player who is to move in it. */
export function evaluate(state: State): number {
  const me = state.turn;
  const opp = me === 0 ? 1 : 0;
  const mine = state.pits[me];
  const theirs = state.pits[opp];
  let score = 0;
  for (let pit = 0; pit < mine.length; pit++) score += 10 * (mine[pit] - theirs[pit]);
  score += 10 * (state.store[me] - state.store[opp]);
  // Seeds in the front row can be taken; pits in the front row are what keep a player alive.
  for (let pit = 0; pit < FRONT; pit++) {
    if (mine[pit] > 0) score += 4;
    if (theirs[pit] > 0) score -= 4;
    if (mine[pit] > 0 && theirs[7 - pit] > 0) score += mine[pit] - theirs[7 - pit];
  }
  if (state.house[me] && mine[HOUSE] >= HOUSE_SEEDS) score += 25;
  if (state.house[opp] && theirs[HOUSE] >= HOUSE_SEEDS) score -= 25;
  return score;
}

/** Most promising first, so that poor lines are abandoned early. */
function ordered(all: Outcome[]): Outcome[] {
  return all
    .map((outcome) => ({ outcome, value: outcome.next.winner === null ? evaluate(outcome.next) : -WIN }))
    .sort((a, b) => a.value - b.value)
    .map((entry) => entry.outcome);
}

/**
 * The move to play, looking `depth` turns ahead and at no more than `limit`
 * positions. Null when there is no legal move.
 */
export function choose(state: State, depth: number, limit = 150_000): Move | null {
  let seen = 0;

  const search = (at: State, left: number, alpha: number, beta: number, ply: number): number => {
    if (at.winner !== null) return at.winner === at.turn ? WIN - ply : ply - WIN;
    if (left === 0 || seen >= limit) return evaluate(at);
    const all = outcomes(at);
    if (all.length === 0) return ply - WIN; // no move is a loss
    let best = -Infinity;
    for (const outcome of ordered(all)) {
      seen++;
      const value = -search(outcome.next, left - 1, -beta, -alpha, ply + 1);
      if (value > best) best = value;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  };

  let move: Move | null = null;
  let best = -Infinity;
  for (const outcome of ordered(outcomes(state))) {
    seen++;
    const value = -search(outcome.next, depth - 1, -Infinity, -best, 1);
    if (value > best) {
      best = value;
      move = outcome.move;
    }
  }
  return move;
}

/** The three opponents, by how many turns ahead they look. */
export const LEVELS = [
  { id: "mwanafunzi", name: "Mwanafunzi", gloss: "the learner", depth: 1 },
  { id: "fundi", name: "Fundi", gloss: "the craftsman", depth: 3 },
  { id: "bingwa", name: "Bingwa", gloss: "the master", depth: 8 },
] as const;

export type LevelId = (typeof LEVELS)[number]["id"];
