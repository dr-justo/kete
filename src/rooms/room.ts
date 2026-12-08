import { initial, type Move, NORTH, play, type Player, SOUTH, type State, type Variant } from "@/bao/rules";

/**
 * A game between two people who are not at the same screen. The server keeps
 * one of these for each game and plays every move it is sent through the
 * rules, so neither player has to take the other's word for a position.
 */
export type Room = {
  readonly variant: Variant;
  /** One secret for each seat: South's, and North's once a second player has joined. */
  readonly tokens: readonly [string, string | null];
  readonly moves: readonly Move[];
  /** The position after those moves. */
  readonly state: State;
};

/** What either player, or anyone else, may be told about a game: everything but the secrets. */
export type RoomView = {
  variant: Variant;
  joined: boolean;
  /** How many moves have been made in all. */
  plies: number;
  /** The moves from the one that was asked for onwards. */
  moves: Move[];
};

export type Refusal = "seat" | "alone" | "over" | "turn" | "behind" | "illegal";

export const isVariant = (value: unknown): value is Variant => value === "kiswahili" || value === "kujifunza";

/** Whether something sent to the server has the shape of a move. Whether it is legal is the rules' business. */
export function isMove(value: unknown): value is Move {
  if (typeof value !== "object" || value === null) return false;
  const { pit, dir, house } = value as Record<string, unknown>;
  return (
    Number.isInteger(pit) &&
    (pit as number) >= 0 &&
    (pit as number) < 16 &&
    (dir === 1 || dir === -1) &&
    typeof house === "boolean"
  );
}

/** A new game. Whoever starts it sits South, who plays first. */
export const open = (variant: Variant, token: string): Room => ({
  variant,
  tokens: [token, null],
  moves: [],
  state: initial(variant),
});

/** The game with a second player in North's seat, or null if that seat is taken. */
export const join = (room: Room, token: string): Room | null =>
  room.tokens[1] === null ? { ...room, tokens: [room.tokens[0], token] } : null;

export function seatOf(room: Room, token: unknown): Player | null {
  if (typeof token !== "string" || token === "") return null;
  if (token === room.tokens[0]) return SOUTH;
  return token === room.tokens[1] ? NORTH : null;
}

const same = (a: Move, b: Move) => a.pit === b.pit && a.dir === b.dir && a.house === b.house;

/**
 * The game with one more move, or the reason the move is refused. `ply` is
 * the number of moves the sender had seen. A move that is already there, sent
 * again because the answer was lost on the way, is accepted and changes nothing.
 */
export function add(room: Room, token: unknown, ply: number, move: Move): Room | Refusal {
  const seat = seatOf(room, token);
  if (seat === null) return "seat";
  if (ply < room.moves.length) return same(room.moves[ply], move) ? room : "behind";
  if (ply > room.moves.length) return "behind";
  if (room.tokens[1] === null) return "alone";
  if (room.state.winner !== null) return "over";
  if (room.state.turn !== seat) return "turn";
  const outcome = play(room.state, move);
  if (!outcome) return "illegal";
  return { ...room, moves: [...room.moves, move], state: outcome.next };
}

export const view = (room: Room, from = 0): RoomView => ({
  variant: room.variant,
  joined: room.tokens[1] !== null,
  plies: room.moves.length,
  moves: room.moves.slice(Math.max(0, from)),
});
