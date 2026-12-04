import { describe, expect, it } from "vitest";

import { choose, evaluate, LEVELS } from "@/bao/ai";
import { initial, NORTH, outcomes, play, position, SOUTH, type State, type Variant } from "@/bao/rules";
import { LESSONS } from "@/content/lessons";

const random = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};

/** A game between two depths of look-ahead, after a random first move each. */
function game(variant: Variant, south: number, north: number, pick: () => number): State {
  let state = initial(variant);
  for (let ply = 0; ply < 300 && state.winner === null; ply++) {
    const all = outcomes(state);
    const move =
      ply < 2
        ? all[Math.floor(pick() * all.length)].move
        : choose(state, state.turn === SOUTH ? south : north)!;
    state = play(state, move)!.next;
  }
  return state;
}

describe("the computer", () => {
  it("takes a win when one is there", () => {
    const { state } = LESSONS.find((lesson) => lesson.id === "winning")!;
    for (const level of LEVELS) {
      expect(play(state, choose(state, level.depth)!)!.next.winner).toBe(SOUTH);
    }
  });

  it("always answers a position the same way", () => {
    const state = initial("kiswahili");
    expect(choose(state, 5)).toEqual(choose(state, 5));
  });

  it("has no move when the game is over", () => {
    expect(choose({ ...initial("kiswahili"), winner: SOUTH }, 3)).toBeNull();
  });

  it("judges a position by who is to move", () => {
    const state = position(`
      0 0 0 0 0 0 0 0
      0 0 0 2 0 0 0 0
      0 0 3 0 0 4 0 0
      0 0 0 0 0 5 0 0`);
    expect(evaluate(state)).toBeGreaterThan(0);
    expect(evaluate({ ...state, turn: NORTH })).toBe(-evaluate(state));
  });

  it("plays better the further it looks ahead", () => {
    const pick = random(5);
    let deep = 0;
    for (let round = 0; round < 10; round++) {
      if (game("kiswahili", 3, 1, pick).winner === SOUTH) deep++;
      if (game("kiswahili", 1, 3, pick).winner === NORTH) deep++;
    }
    expect(deep).toBeGreaterThanOrEqual(16);
  });
});
