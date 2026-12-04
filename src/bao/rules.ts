/**
 * The rules of Bao, as transcribed by Alex de Voogt from the masters of
 * Zanzibar and set out for a computer by H. H. L. M. Donkers ("Zanzibar Bao
 * Rules for the Computer", 2001). Rule numbers in the comments are Donkers'.
 *
 * Each player owns sixteen pits, numbered here from 0 to 15 as the seeds travel
 * clockwise: 0 to 7 is the front row from the player's left to right, and 8 to
 * 15 is the back row from right to left. Front pit i faces the opponent's front
 * pit 7 - i.
 */

export type Player = 0 | 1;
export const SOUTH: Player = 0;
export const NORTH: Player = 1;

/** Clockwise is 1, anticlockwise is -1. */
export type Direction = 1 | -1;

/** Bao la kiswahili is the full game; Bao la kujifunza is the one beginners learn on. */
export type Variant = "kiswahili" | "kujifunza";

export const PITS = 16;
export const FRONT = 8;
/** The nyumba, or house: the fifth pit from the left of the front row. */
export const HOUSE = 4;
export const LEFT_KICHWA = 0;
export const RIGHT_KICHWA = 7;
/** A house is only a house, with the rules that go with it, while it holds this many seeds. */
export const HOUSE_SEEDS = 6;
/** Rule 1.5a: a move that sows more seeds than this is taken to go on for ever, and may not be played. */
export const SOWING_LIMIT = 1200;

export type State = {
  readonly variant: Variant;
  /** Seeds in each pit, by player. */
  readonly pits: readonly [readonly number[], readonly number[]];
  /** Seeds still in hand. While a player has any, that player is in the namua stage. */
  readonly store: readonly [number, number];
  /** Whether each player still owns a house. */
  readonly house: readonly [boolean, boolean];
  readonly turn: Player;
  /** Rule 4.1, takasia: a pit the player to move may not empty this turn. */
  readonly held: number | null;
  readonly winner: Player | null;
};

export type Move = {
  /** Where the move starts: the pit a seed is entered into, or the pit that is lifted. */
  readonly pit: number;
  /**
   * The way the seeds go round. For a capture in the namua stage this is the
   * choice of kichwa: 1 starts from the left kichwa, -1 from the right.
   */
  readonly dir: Direction;
  /** Rule 2.5b: carry on through the house instead of stopping at it. */
  readonly house: boolean;
};

export type Stop = "empty" | "house" | "held" | "win" | "loss";

/** What happens during a move, one hand movement at a time, for drawing it. */
export type Step =
  | { readonly type: "enter"; readonly pit: number }
  | { readonly type: "lift"; readonly pit: number; readonly count: number }
  | { readonly type: "capture"; readonly pit: number; readonly count: number }
  | { readonly type: "sow"; readonly pit: number };

export type Outcome = {
  readonly move: Move;
  /** A mtaji turn captures; a takasa turn does not and cannot. */
  readonly kind: "capture" | "takasa";
  readonly next: State;
  readonly steps: readonly Step[];
  readonly stop: Stop;
  /** Whether the mover had to decide between stopping at the house and playing it. */
  readonly choice: boolean;
};

const other = (player: Player): Player => (player === 0 ? 1 : 0);
const wrap = (pit: number): number => ((pit % PITS) + PITS) % PITS;

export function initial(variant: Variant): State {
  const row = (fill: (pit: number) => number) => Array.from({ length: PITS }, (_, pit) => fill(pit));
  if (variant === "kujifunza") {
    // Every seed is on the board from the start, two to a pit, and there is no house.
    const pits = row(() => 2);
    return base(variant, [pits, [...pits]], [0, 0], [false, false]);
  }
  // Rule 2.1: six in the house, two in each of the next two pits to its right, 22 in hand.
  const pits = row((pit) => (pit === HOUSE ? 6 : pit === HOUSE + 1 || pit === HOUSE + 2 ? 2 : 0));
  return base(variant, [pits, [...pits]], [22, 22], [true, true]);
}

function base(
  variant: Variant,
  pits: [number[], number[]],
  store: [number, number],
  house: [boolean, boolean],
): State {
  return { variant, pits, store, house, turn: SOUTH, held: null, winner: null };
}

/**
 * A position written the way it is seen from South's side of the board: four
 * lines of eight numbers, North's back row first and South's back row last.
 */
export function position(
  rows: string,
  rest: Partial<Pick<State, "variant" | "store" | "house" | "turn" | "held">> = {},
): State {
  const lines = rows
    .trim()
    .split("\n")
    .map((line) => line.trim().split(/\s+/).map(Number));
  if (lines.length !== 4 || lines.some((line) => line.length !== FRONT || line.some(Number.isNaN))) {
    throw new Error("A position is four rows of eight numbers.");
  }
  const [northBack, northFront, southFront, southBack] = lines;
  return {
    ...base("kiswahili", [[], []], [0, 0], [false, false]),
    ...rest,
    pits: [
      [...southFront, ...southBack.toReversed()],
      [...northFront.toReversed(), ...northBack],
    ],
  };
}

/** Whether the player to move still has seeds in hand. */
export function inNamua(state: State): boolean {
  return state.store[state.turn] > 0;
}

function frontEmpty(pits: readonly number[]): boolean {
  for (let pit = 0; pit < FRONT; pit++) if (pits[pit] > 0) return false;
  return true;
}

/** Rule 1.4b: a capture at a kichwa or kimbi is sown from the kichwa on that side. */
function forced(pit: number): Direction | null {
  return pit <= 1 ? 1 : pit >= 6 ? -1 : null;
}

type Start = { pit: number; dir: Direction; end: number };

/**
 * Rule 3.4: the ways to begin a capture in the mtaji stage. A pit of 2 to 15
 * seeds is sown, and its last seed must land in an occupied pit of the front
 * row that faces an occupied pit.
 */
function mtajiCaptures(mine: readonly number[], theirs: readonly number[]): Start[] {
  const starts: Start[] = [];
  for (let pit = 0; pit < PITS; pit++) {
    const seeds = mine[pit];
    if (seeds < 2 || seeds > 15) continue;
    for (const dir of [1, -1] as const) {
      const end = wrap(pit + dir * seeds);
      if (end < FRONT && mine[end] > 0 && theirs[7 - end] > 0) starts.push({ pit, dir, end });
    }
  }
  return starts;
}

function simulate(
  state: State,
  pit: number,
  dir: Direction,
  capturing: boolean,
  playHouse: boolean,
  trace: boolean,
): Outcome | null {
  const me = state.turn;
  const opp = other(me);
  const mine = state.pits[me].slice();
  const theirs = state.pits[opp].slice();
  const house: [boolean, boolean] = [state.house[0], state.house[1]];
  const store: [number, number] = [state.store[0], state.store[1]];
  const namua = store[me] > 0;
  const steps: Step[] = [];
  let d = dir;
  let sown = 0;
  let choice = false;

  const sow = (from: number, count: number): number => {
    let last = from;
    for (let k = 0; k < count; k++) {
      last = wrap(from + d * k);
      mine[last]++;
      if (trace) steps.push({ type: "sow", pit: last });
    }
    sown += count;
    return last;
  };

  const lift = (from: number, count: number): number => {
    mine[from] -= count;
    if (from === HOUSE && mine[from] === 0) house[me] = false; // rule 2.5a
    if (trace) steps.push({ type: "lift", pit: from, count });
    return sow(wrap(from + d), count);
  };

  /** Rule 1.4: take the facing pit and sow it from a kichwa. */
  const capture = (from: number): number => {
    const facing = 7 - from;
    const count = theirs[facing];
    theirs[facing] = 0;
    if (facing === HOUSE) house[opp] = false;
    if (!namua) house[0] = house[1] = false; // rules 2.5a and 3.2
    if (trace) steps.push({ type: "capture", pit: facing, count });
    d = forced(from) ?? d;
    return sow(d === 1 ? LEFT_KICHWA : RIGHT_KICHWA, count);
  };

  let at: number;
  if (namua) {
    store[me]--;
    mine[pit]++;
    if (trace) steps.push({ type: "enter", pit });
    if (capturing) at = capture(pit);
    // Rule 2.4b: a full house that must be played is only taxed of two seeds.
    else if (pit === HOUSE && house[me] && state.pits[me][pit] >= HOUSE_SEEDS) at = lift(pit, 2);
    else at = lift(pit, mine[pit]);
  } else {
    at = lift(pit, mine[pit]);
  }

  let stop: Stop;
  for (;;) {
    if (sown > SOWING_LIMIT) return null;
    if (frontEmpty(theirs)) {
      stop = "win"; // rule 1.2, even in the middle of a move
      break;
    }
    if (frontEmpty(mine)) {
      stop = "loss";
      break;
    }
    if (mine[at] === 1) {
      stop = "empty"; // rule 1.5
      break;
    }
    if (capturing && at < FRONT && theirs[7 - at] > 0) {
      at = capture(at); // rule 1.6c
      continue;
    }
    if (namua && at === HOUSE && house[me] && mine[at] >= HOUSE_SEEDS) {
      // Rule 2.5b: a takasa stops at the house; a capturing move may.
      if (!capturing) {
        stop = "house";
        break;
      }
      choice = true;
      if (!playHouse) {
        stop = "house";
        break;
      }
    }
    if (at === state.held) {
      stop = "held"; // rule 4.1b
      break;
    }
    at = lift(at, mine[at]); // rule 1.6, endelea
  }

  const pits: [number[], number[]] = me === SOUTH ? [mine, theirs] : [theirs, mine];
  return {
    move: { pit, dir, house: choice && playHouse },
    kind: capturing ? "capture" : "takasa",
    next: {
      variant: state.variant,
      pits,
      store,
      house,
      turn: opp,
      held: null,
      winner: stop === "win" ? me : stop === "loss" ? opp : null,
    },
    steps,
    stop,
    choice,
  };
}

/**
 * Rule 4.1, takasia. After a takasa in the mtaji stage, if the opponent must
 * takasa too and exactly one of their pits could then be captured, they may
 * not empty that pit. Returns the pit, or null.
 */
function takasia(next: State): number | null {
  if (next.winner !== null || next.store[0] > 0 || next.store[1] > 0) return null;
  const mover = next.turn;
  const theirs = next.pits[mover];
  const mine = next.pits[other(mover)];
  if (mtajiCaptures(theirs, mine).length > 0) return null;
  const threatened = new Set(mtajiCaptures(mine, theirs).map((start) => 7 - start.end));
  if (threatened.size !== 1) return null;
  const [pit] = threatened;
  // Rules 4.1a and 4.1c: the house, the last occupied pit and the last pit that can be played are never held.
  if (pit === HOUSE && next.house[mover]) return null;
  let occupied = 0;
  let playable = 0;
  for (let p = 0; p < FRONT; p++) {
    if (theirs[p] > 0) occupied++;
    if (theirs[p] > 1) playable++;
  }
  if (occupied === 1) return null;
  if (playable === 1 && theirs[pit] > 1) return null;
  return pit;
}

/** Every legal move for the player to move, with what each one leads to. */
export function outcomes(state: State, trace = false): Outcome[] {
  if (state.winner !== null) return [];
  const me = state.turn;
  const mine = state.pits[me];
  const theirs = state.pits[other(me)];
  const found: Outcome[] = [];
  const add = (outcome: Outcome | null) => {
    if (outcome) found.push(outcome);
  };

  const filled: number[] = [];
  for (let pit = 0; pit < FRONT; pit++) if (mine[pit] > 0) filled.push(pit);
  // Rules 2.4a and 3.5b: a lone kichwa may not be sown away into the back row.
  const directions = (pit: number): readonly Direction[] =>
    filled.length === 1 && pit === LEFT_KICHWA
      ? [1]
      : filled.length === 1 && pit === RIGHT_KICHWA
        ? [-1]
        : [1, -1];

  if (inNamua(state)) {
    const captures = filled.filter((pit) => theirs[7 - pit] > 0);
    if (captures.length > 0) {
      // Rule 2.3: enter a seed where a pit faces an occupied pit, and take that pit.
      for (const pit of captures) {
        const side = forced(pit);
        for (const dir of side === null ? ([1, -1] as const) : [side]) {
          const stopped = simulate(state, pit, dir, true, false, trace);
          add(stopped);
          if (stopped?.choice) add(simulate(state, pit, dir, true, true, trace));
        }
      }
      return found;
    }
    // Rule 2.4: takasa, from the front row only.
    const larger = filled.some((pit) => mine[pit] > 1);
    for (const pit of filled) {
      const fullHouse = pit === HOUSE && state.house[me] && mine[pit] >= HOUSE_SEEDS;
      if (fullHouse && filled.length > 1) continue; // rule 2.4b
      if (mine[pit] === 1 && larger && !state.house[me]) continue; // rule 2.4c
      for (const dir of directions(pit)) add(simulate(state, pit, dir, false, false, trace));
    }
    return found;
  }

  const captures = mtajiCaptures(mine, theirs);
  if (captures.length > 0) {
    for (const start of captures) add(simulate(state, start.pit, start.dir, true, false, trace));
    return found;
  }
  // Rule 3.5: takasa, from the front row if any pit there can be played.
  const playable = (from: number, to: number) => {
    const pits: number[] = [];
    for (let pit = from; pit < to; pit++) if (mine[pit] > 1 && pit !== state.held) pits.push(pit);
    return pits;
  };
  const front = playable(0, FRONT);
  for (const pit of front.length > 0 ? front : playable(FRONT, PITS)) {
    for (const dir of directions(pit)) {
      const outcome = simulate(state, pit, dir, false, false, trace);
      if (outcome) found.push({ ...outcome, next: { ...outcome.next, held: takasia(outcome.next) } });
    }
  }
  return found;
}

/** Rule 1.2: a player who cannot move has lost. */
function settle(state: State): State {
  if (state.winner !== null || outcomes(state).length > 0) return state;
  return { ...state, winner: other(state.turn) };
}

const same = (a: Move, b: Move) => a.pit === b.pit && a.dir === b.dir && a.house === b.house;

/** Plays a move, or returns null if it is not a legal one. */
export function play(state: State, move: Move): Outcome | null {
  const outcome = outcomes(state, true).find((candidate) => same(candidate.move, move));
  return outcome ? { ...outcome, next: settle(outcome.next) } : null;
}

/** The seeds a player has on the board and in hand. */
export function seeds(state: State, player: Player): number {
  return state.pits[player].reduce((sum, pit) => sum + pit, state.store[player]);
}
