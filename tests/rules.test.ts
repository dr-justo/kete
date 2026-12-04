import { describe, expect, it } from "vitest";

import { notate } from "@/bao/notation";
import { HOUSE, initial, NORTH, outcomes, play, position, seeds, SOUTH, type State } from "@/bao/rules";

const moves = (state: State) => outcomes(state, true).map((outcome) => notate(state, outcome));
const find = (state: State, text: string) => {
  const outcome = outcomes(state, true).find((candidate) => notate(state, candidate) === text);
  if (!outcome) throw new Error(`${text} is not among ${moves(state).join(" ")}`);
  return outcome;
};

describe("setting up", () => {
  it("gives each player ten seeds on the board and 22 in hand in Bao la kiswahili", () => {
    const state = initial("kiswahili");
    expect(state.pits[SOUTH].slice(0, 8)).toEqual([0, 0, 0, 0, 6, 2, 2, 0]);
    expect(state.pits[NORTH]).toEqual(state.pits[SOUTH]);
    expect(state.store).toEqual([22, 22]);
    expect(seeds(state, SOUTH)).toBe(32);
  });

  it("puts every seed on the board, two to a pit, in Bao la kujifunza", () => {
    const state = initial("kujifunza");
    expect(state.pits[SOUTH]).toEqual(Array(16).fill(2));
    expect(state.store).toEqual([0, 0]);
    expect(state.house).toEqual([false, false]);
  });

  it("reads a position the way it is seen from South", () => {
    const state = position(`
      1 0 0 0 0 0 0 2
      0 0 0 0 0 0 0 3
      4 0 0 0 0 0 0 0
      5 0 0 0 0 0 0 6`);
    expect(state.pits[SOUTH][0]).toBe(4);
    expect(state.pits[SOUTH][8]).toBe(6);
    expect(state.pits[SOUTH][15]).toBe(5);
    expect(state.pits[NORTH][0]).toBe(3);
    expect(state.pits[NORTH][8]).toBe(1);
    expect(state.pits[NORTH][15]).toBe(2);
  });
});

describe("the namua stage", () => {
  it("opens with a takasa, and never from the full house", () => {
    expect(moves(initial("kiswahili"))).toEqual(["6R*", "6L*", "7R*", "7L*"]);
  });

  it("makes a capture compulsory", () => {
    const state = position(
      `
      0 0 0 0 0 0 0 0
      0 0 3 0 0 0 0 0
      0 0 2 0 6 2 0 0
      0 0 0 0 0 0 0 0`,
      { store: [20, 20], house: [true, false] },
    );
    expect(moves(state)).toEqual(["3L", "3R"]);
  });

  it("sows a capture from the left kichwa clockwise, or from the right one anticlockwise", () => {
    const state = position(
      `
      0 0 0 0 0 0 0 0
      0 0 3 0 0 0 0 0
      0 0 2 0 6 2 0 0
      0 0 0 0 0 0 0 0`,
      { store: [20, 20], house: [true, false] },
    );
    // Three seeds from the left: pits 1, 2 and 3. The third now holds four, so it is lifted and sown on.
    const left = find(state, "3L");
    expect(left.steps.slice(0, 5)).toEqual([
      { type: "enter", pit: 2 },
      { type: "capture", pit: 5, count: 3 },
      { type: "sow", pit: 0 },
      { type: "sow", pit: 1 },
      { type: "sow", pit: 2 },
    ]);
    const right = find(state, "3R");
    expect(right.steps.slice(2, 5)).toEqual([
      { type: "sow", pit: 7 },
      { type: "sow", pit: 6 },
      { type: "sow", pit: 5 },
    ]);
    expect(seeds(left.next, SOUTH)).toBe(seeds(state, SOUTH) + 3);
  });

  it("leaves no choice of kichwa for a capture in a kichwa or kimbi", () => {
    const state = position(
      `
      0 0 0 0 0 0 0 0
      0 4 0 0 0 0 0 2
      0 1 0 0 0 0 0 1
      0 0 0 0 0 0 0 0`,
      { store: [20, 20] },
    );
    expect(moves(state)).toEqual(["2", "8"]);
    expect(find(state, "2").steps[2]).toEqual({ type: "sow", pit: 0 });
    expect(find(state, "8").steps[2]).toEqual({ type: "sow", pit: 7 });
  });

  it("ends a takasa that reaches the house", () => {
    const state = position(
      `
      0 0 0 0 0 0 0 0
      1 0 0 0 0 0 0 0
      0 0 1 0 6 0 0 0
      0 0 0 0 0 0 0 0`,
      { store: [20, 20], house: [true, false] },
    );
    const outcome = find(state, "3R*");
    expect(outcome.stop).toBe("house");
    expect(outcome.next.pits[SOUTH][HOUSE]).toBe(7);
    expect(outcome.next.house[SOUTH]).toBe(true);
  });

  it("lets a capturing move stop at the house or play it", () => {
    const state = position(
      `
      0 0 0 0 0 0 0 0
      0 0 4 0 0 0 0 1
      0 0 1 0 6 0 0 0
      0 0 0 0 0 0 0 0`,
      { store: [20, 20], house: [true, false] },
    );
    // The four captured seeds, sown from the right kichwa, end in the house.
    expect(moves(state)).toEqual(["3L", "3R", "3R>"]);
    const stopped = find(state, "3R");
    expect(stopped.stop).toBe("house");
    expect(stopped.choice).toBe(true);
    expect(stopped.next.house[SOUTH]).toBe(true);
    const played = find(state, "3R>");
    expect(played.next.house[SOUTH]).toBe(false);
    expect(played.steps.slice(0, stopped.steps.length)).toEqual(stopped.steps);
  });

  it("only taxes a full house of two seeds when no other pit can be played", () => {
    const state = position(
      `
      0 0 0 0 0 0 0 0
      0 0 0 0 0 0 0 4
      0 0 0 0 8 0 0 0
      0 0 0 0 0 0 0 0`,
      { store: [20, 20], house: [true, false] },
    );
    const outcome = find(state, "5R*");
    expect(outcome.steps.slice(0, 2)).toEqual([
      { type: "enter", pit: 4 },
      { type: "lift", pit: 4, count: 2 },
    ]);
    expect(outcome.next.pits[SOUTH][HOUSE]).toBe(7);
    expect(outcome.next.house[SOUTH]).toBe(true);
  });

  it("does not let a lone seed be played while a larger pit can be, once the house is gone", () => {
    const state = position(
      `
      0 0 0 0 0 0 0 0
      0 0 0 0 0 0 0 4
      0 1 0 3 0 0 0 0
      0 0 0 0 0 0 0 0`,
      { store: [20, 20] },
    );
    expect(moves(state)).toEqual(["4R*", "4L*"]);
  });

  it("keeps a lone kichwa in the front row", () => {
    const state = position(
      `
      0 0 0 0 0 0 0 0
      0 4 0 0 0 0 0 0
      3 0 0 0 0 0 0 0
      0 0 0 0 0 0 0 0`,
      { store: [20, 20] },
    );
    expect(moves(state)).toEqual(["1R*"]);
  });
});

describe("the mtaji stage", () => {
  // Diagram 23 of Rob Nierse's account of the rules: two captures, of five and of six.
  const diagram = position(`
    0 0 0 0 0 0 0 0
    0 0 0 0 5 6 0 0
    0 3 0 0 4 1 0 0
    0 9 0 0 0 0 0 0`);

  it("finds the two captures the rule book shows", () => {
    expect(moves(diagram)).toEqual(["A2R", "B2R"]);
    expect(find(diagram, "A2R").steps).toContainEqual({ type: "capture", pit: 3, count: 5 });
    expect(find(diagram, "B2R").steps).toContainEqual({ type: "capture", pit: 2, count: 6 });
  });

  it("carries a capture on in the direction of the move", () => {
    // Three seeds sown to the right end in the fifth pit; the five captured are sown from the left kichwa.
    const steps = find(diagram, "A2R").steps;
    const capture = steps.findIndex((step) => step.type === "capture");
    expect(steps[capture + 1]).toEqual({ type: "sow", pit: 0 });
  });

  it("plays a takasa from the front row when it can, and never from a lone seed", () => {
    const state = position(`
      0 0 0 0 0 0 0 0
      0 0 0 0 0 0 0 0
      1 0 2 0 0 0 0 0
      0 0 0 0 0 0 0 5`);
    expect(moves(state)).toEqual(["A3R*", "A3L*"]);
  });

  it("plays from the back row when the front row holds only lone seeds", () => {
    const state = position(`
      0 0 0 0 0 0 0 3
      0 0 0 0 0 0 0 0
      1 0 1 0 0 0 0 0
      0 0 0 3 0 0 0 0`);
    expect(moves(state)).toEqual(["B4L*", "B4R*"]);
  });

  it("holds a pit under takasia", () => {
    // South plays without capturing. North then cannot capture either, and South threatens one pit only.
    const state = position(`
      0 0 0 0 0 0 0 0
      0 0 0 3 0 0 2 0
      0 1 2 1 0 0 0 0
      0 0 0 0 0 0 0 0`);
    const outcome = find(state, "A3L*");
    expect(outcome.next.held).toBe(4);
    expect(moves(outcome.next)).toEqual(["a2R*", "a2L*"]);
  });

  it("ends a move that comes to rest in the held pit", () => {
    const state = position(
      `
      0 0 0 0 0 0 0 0
      0 0 0 3 0 2 0 0
      2 0 0 0 0 0 0 0
      0 0 0 0 0 0 0 0`,
      { turn: NORTH, held: 4 },
    );
    const outcome = find(state, "a3R*");
    expect(outcome.stop).toBe("held");
    expect(outcome.next.pits[NORTH][4]).toBe(4);
  });
});

describe("winning", () => {
  it("is emptying the front row of the other player", () => {
    const state = position(
      `
      0 0 0 0 0 0 0 4
      0 0 2 0 0 0 0 0
      0 0 1 0 0 0 0 0
      0 0 0 0 0 0 3 0`,
      { store: [3, 3] },
    );
    const outcome = find(state, "3L");
    expect(outcome.stop).toBe("win");
    expect(outcome.next.winner).toBe(SOUTH);
    expect(outcomes(outcome.next)).toEqual([]);
  });

  it("is also leaving the other player without a move", () => {
    const state = position(`
      0 0 0 0 0 0 0 0
      1 0 0 0 0 0 0 0
      0 0 0 2 0 0 0 0
      0 0 0 0 0 0 0 0`);
    const outcome = play(state, { pit: 3, dir: 1, house: false })!;
    expect(outcome.stop).toBe("empty");
    expect(outcome.next.winner).toBe(SOUTH);
  });
});

describe("any game", () => {
  // A small generator, so that the same games are played on every run.
  const random = (seed: number) => () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };

  it.each(["kiswahili", "kujifunza"] as const)("keeps all 64 seeds in play: %s", (variant) => {
    const pick = random(variant === "kiswahili" ? 7 : 11);
    let finished = 0;
    for (let game = 0; game < 150; game++) {
      let state = initial(variant);
      for (let ply = 0; ply < 400 && state.winner === null; ply++) {
        const all = outcomes(state);
        expect(all.length).toBeGreaterThan(0);
        if (state.held !== null) expect(all.map((outcome) => outcome.move.pit)).not.toContain(state.held);
        const outcome = play(state, all[Math.floor(pick() * all.length)].move)!;
        state = outcome.next;
        expect(seeds(state, SOUTH) + seeds(state, NORTH)).toBe(64);
        expect(Math.min(...state.pits[SOUTH], ...state.pits[NORTH], ...state.store)).toBeGreaterThanOrEqual(
          0,
        );
      }
      if (state.winner !== null) finished++;
    }
    expect(finished).toBeGreaterThan(100);
  });
});
