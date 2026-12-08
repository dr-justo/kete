import { describe, expect, it } from "vitest";

import { choose } from "@/bao/ai";
import { read } from "@/bao/notation";
import { RECORD } from "@/bao/record";
import { initial, type Move, NORTH, outcomes, SOUTH } from "@/bao/rules";
import { add, isMove, isVariant, join, open, type Room, seatOf, view } from "@/rooms/room";
import { memory } from "@/rooms/store";

const two = (variant: "kiswahili" | "kujifunza" = "kiswahili") => join(open(variant, "south"), "north")!;
const firstMove = (room: Room): Move => outcomes(room.state)[0].move;
const made = (result: ReturnType<typeof add>): Room => {
  if (typeof result === "string") throw new Error(`refused: ${result}`);
  return result;
};

describe("a game by link", () => {
  it("starts with South seated, North's seat empty and the opening position", () => {
    const room = open("kiswahili", "south");
    expect(seatOf(room, "south")).toBe(SOUTH);
    expect(room.tokens[1]).toBeNull();
    expect(room.state).toEqual(initial("kiswahili"));
    expect(view(room)).toEqual({ variant: "kiswahili", joined: false, plies: 0, moves: [] });
  });

  it("seats a second player as North, and no third", () => {
    const room = two();
    expect(seatOf(room, "north")).toBe(NORTH);
    expect(join(room, "late")).toBeNull();
    expect(seatOf(room, "late")).toBeNull();
    expect(seatOf(room, "")).toBeNull();
    expect(seatOf(room, null)).toBeNull();
  });

  it("never tells a seat's secret", () => {
    expect(JSON.stringify(view(two()))).not.toMatch(/south|north/);
  });

  it("waits for a second player before the first move", () => {
    const room = open("kiswahili", "south");
    expect(add(room, "south", 0, firstMove(room))).toBe("alone");
  });

  it("takes a move only from the player whose turn it is", () => {
    const room = two();
    const move = firstMove(room);
    expect(add(room, "stranger", 0, move)).toBe("seat");
    expect(add(room, "north", 0, move)).toBe("turn");
    const next = made(add(room, "south", 0, move));
    expect(next.moves).toEqual([move]);
    expect(next.state.turn).toBe(NORTH);
    expect(add(next, "south", 1, firstMove(next))).toBe("turn");
  });

  it("refuses a move the rules do not allow", () => {
    const room = two();
    const legal = outcomes(room.state).map((outcome) => outcome.move);
    const illegal = Array.from({ length: 16 }, (_, pit) => ({ pit, dir: 1 as const, house: false })).find(
      (move) => !legal.some((other) => other.pit === move.pit && other.dir === move.dir && !other.house),
    )!;
    expect(add(room, "south", 0, illegal)).toBe("illegal");
  });

  it("accepts the same move twice, and nothing else in its place", () => {
    const room = two();
    const move = firstMove(room);
    const once = made(add(room, "south", 0, move));
    expect(add(once, "south", 0, move)).toBe(once);
    expect(add(once, "south", 0, { ...move, dir: move.dir === 1 ? -1 : 1 })).toBe("behind");
    expect(add(once, "north", 5, firstMove(once))).toBe("behind");
  });

  it("plays the 1994 championship game to the same position as the rules do", () => {
    let room = two();
    let state = initial("kiswahili");
    RECORD.moves.forEach((text, ply) => {
      const outcome = read(state, text)!;
      room = made(add(room, ply % 2 === 0 ? "south" : "north", ply, outcome.move));
      state = outcome.next;
    });
    expect(room.state).toEqual(state);
    expect(view(room, 50).moves).toHaveLength(2);
    expect(view(room, 50).plies).toBe(52);
  });

  it("takes no move once the game is won", () => {
    let room = two("kujifunza");
    for (let ply = 0; room.state.winner === null && ply < 2000; ply++) {
      room = made(add(room, ply % 2 === 0 ? "south" : "north", ply, choose(room.state, 1)!));
    }
    expect(room.state.winner).not.toBeNull();
    const seat = room.moves.length % 2 === 0 ? "south" : "north";
    expect(add(room, seat, room.moves.length, { pit: 0, dir: 1, house: false })).toBe("over");
  });

  it("knows a move and a game by their shape", () => {
    expect(isMove({ pit: 3, dir: -1, house: false })).toBe(true);
    expect(isMove({ pit: 16, dir: 1, house: false })).toBe(false);
    expect(isMove({ pit: 1.5, dir: 1, house: false })).toBe(false);
    expect(isMove({ pit: 3, dir: 2, house: false })).toBe(false);
    expect(isMove({ pit: 3, dir: 1 })).toBe(false);
    expect(isMove("3L")).toBe(false);
    expect(isMove(null)).toBe(false);
    expect(isVariant("kujifunza")).toBe(true);
    expect(isVariant("chess")).toBe(false);
  });
});

describe("the store, in memory", () => {
  it("writes only over what the writer last read", async () => {
    const store = memory();
    expect(await store.get("game")).toBeNull();
    expect(await store.swap("game", null, "one", 60)).toBe(true);
    expect(await store.swap("game", null, "again", 60)).toBe(false);
    expect(await store.swap("game", "stale", "two", 60)).toBe(false);
    expect(await store.swap("game", "one", "two", 60)).toBe(true);
    expect(await store.get("game")).toBe("two");
  });

  it("forgets a game when its time is up", async () => {
    let now = 0;
    const store = memory(() => now);
    await store.swap("game", null, "one", 60);
    now = 59_999;
    expect(await store.get("game")).toBe("one");
    now = 60_000;
    expect(await store.get("game")).toBeNull();
  });

  it("counts within its hour, and starts again after it", async () => {
    let now = 0;
    const store = memory(() => now);
    expect(await store.count("visits", 3600)).toBe(1);
    expect(await store.count("visits", 3600)).toBe(2);
    now = 3_600_000;
    expect(await store.count("visits", 3600)).toBe(1);
  });
});
