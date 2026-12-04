import { describe, expect, it } from "vitest";

import { notate, read } from "@/bao/notation";
import { RECORD } from "@/bao/record";
import { NORTH, outcomes, seeds, SOUTH } from "@/bao/rules";
import { LESSONS } from "@/content/lessons";

const lesson = (id: string) => LESSONS.find((entry) => entry.id === id)!;
const taken = (id: string, move: string) =>
  read(lesson(id).state, move)!
    .steps.filter((step) => step.type === "capture")
    .map((step) => (step.type === "capture" ? step.count : 0));

describe("the lessons", () => {
  it.each(LESSONS.filter((entry) => entry.task))("$id asks for moves that are legal", ({ state, task }) => {
    const legal = outcomes(state).map((outcome) => notate(state, outcome));
    for (const move of task!.want) expect(legal).toContain(move);
    expect(Object.keys(task!.after).sort()).toEqual([...task!.want].sort());
  });

  it("show sowing carried on once, and ended in the back row", () => {
    const steps = read(lesson("sowing").state, "A3R*")!.steps;
    expect(steps.filter((step) => step.type === "lift")).toHaveLength(2);
    expect(steps.at(-1)).toEqual({ type: "sow", pit: 8 });
  });

  it("show the two captures of five and of six, and no other", () => {
    const { state } = lesson("capture");
    expect(outcomes(state).map((outcome) => notate(state, outcome))).toEqual(["A2R", "B2R"]);
    expect(taken("capture", "A2R")).toEqual([5]);
    expect(taken("capture", "B2R")).toEqual([6]);
  });

  it("show a capture of three sown from the left kichwa and carried on twice", () => {
    const steps = read(lesson("namua").state, "3L")!.steps;
    expect(taken("namua", "3L")).toEqual([3]);
    expect(steps[2]).toEqual({ type: "sow", pit: 0 });
    expect(steps.filter((step) => step.type === "lift")).toHaveLength(2);
  });

  it("open the way the championship game did", () => {
    expect(RECORD.moves[0]).toBe("7L*");
    expect(lesson("takasa").task!.want).toContain(RECORD.moves[0]);
  });

  it("show a house of seven kept, or played and lost", () => {
    const { state } = lesson("house");
    const stopped = read(state, "3R")!;
    expect(stopped.stop).toBe("house");
    expect(stopped.next.pits[SOUTH][4]).toBe(7);
    expect(stopped.next.house[SOUTH]).toBe(true);
    const played = read(state, "3R>")!;
    expect(played.next.house[SOUTH]).toBe(false);
    expect(played.steps.at(-1)).toEqual({ type: "sow", pit: 13 });
  });

  it("end in a win with seeds in hand", () => {
    const { state } = lesson("winning");
    expect(seeds(state, SOUTH) + seeds(state, NORTH)).toBe(64);
    for (const move of ["3L", "3R"]) {
      const outcome = read(state, move)!;
      expect(outcome.next.winner).toBe(SOUTH);
      expect(outcome.next.store[SOUTH]).toBeGreaterThan(0);
    }
  });

  it.each(["board", "namua", "takasa", "house"])("%s is a position with all 64 seeds", (id) => {
    const { state } = lesson(id);
    expect(seeds(state, SOUTH) + seeds(state, NORTH)).toBe(64);
  });
});
