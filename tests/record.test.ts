import { describe, expect, it } from "vitest";

import { notate, read } from "@/bao/notation";
import { RECORD } from "@/bao/record";
import { initial, NORTH, outcomes, seeds, SOUTH } from "@/bao/rules";

describe("Ramadhan versus Kijumbe, Zanzibar, 1994", () => {
  it("is a legal game from the first move to the last", () => {
    let state = initial("kiswahili");
    RECORD.moves.forEach((text, ply) => {
      const outcome = read(state, text);
      if (!outcome) {
        const legal = outcomes(state).map((candidate) => notate(state, candidate));
        throw new Error(`Move ${Math.floor(ply / 2) + 1}, ${text}, is not among ${legal.join(" ")}`);
      }
      state = outcome.next;
    });
    expect(RECORD.moves).toHaveLength(52);
    expect(state.winner).toBeNull();
    expect(state.store).toEqual([0, 0]);
    expect(seeds(state, SOUTH) + seeds(state, NORTH)).toBe(64);
  });

  it("left South, who resigned, with eight seeds against fifty-six", () => {
    let state = initial("kiswahili");
    for (const text of RECORD.moves) state = read(state, text)!.next;
    expect(seeds(state, SOUTH)).toBe(8);
    expect(seeds(state, NORTH)).toBe(56);
    expect(state.turn).toBe(SOUTH);
  });

  it("went from seeds in hand to seeds on the board after move 22", () => {
    let state = initial("kiswahili");
    RECORD.moves.slice(0, 44).forEach((text) => (state = read(state, text)!.next));
    expect(state.store).toEqual([0, 0]);
    expect(RECORD.moves[44]).toBe("B2L");
  });
});
