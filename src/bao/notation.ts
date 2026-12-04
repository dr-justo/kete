import { FRONT, inNamua, type Outcome, outcomes, PITS, SOUTH, type State } from "@/bao/rules";

export type Side = "L" | "R";

/**
 * The way the hand goes, as the player sees it. For a capture in the namua
 * stage it is the kichwa the captured seeds are sown from.
 */
export function side(state: State, outcome: Outcome): Side {
  const { pit, dir } = outcome.move;
  if (inNamua(state) && outcome.kind === "capture") return dir === 1 ? "L" : "R";
  // Clockwise is to the right along the front row and to the left along the back.
  return (dir === 1) === pit < FRONT ? "R" : "L";
}

/**
 * The notation de Voogt worked out with the Bao masters. A move is the pit it
 * starts from and the way the hand then goes, L or R as the player sees it.
 * The front row is A and the back row B, in small letters for North, and the
 * pits of each row are numbered 1 to 8 from the player's left. A takasa is
 * marked with an asterisk, and playing the house with ">".
 *
 * In the namua stage the row is left out, since a seed is always entered in
 * the front row, and the letter is left out where the rules leave no choice.
 */
export function notate(state: State, outcome: Outcome): string {
  const { pit, house } = outcome.move;
  const takasa = outcome.kind === "takasa" ? "*" : "";
  const played = house ? ">" : "";
  const hand = side(state, outcome);
  if (inNamua(state)) {
    const forced = outcome.kind === "capture" && (pit <= 1 || pit >= 6);
    return `${pit + 1}${forced ? "" : hand}${takasa}${played}`;
  }
  const front = pit < FRONT;
  const row = state.turn === SOUTH ? (front ? "A" : "B") : front ? "a" : "b";
  return `${row}${front ? pit + 1 : PITS - pit}${hand}${takasa}`;
}

/** The legal move written as `text`, or null. */
export function read(state: State, text: string): Outcome | null {
  return outcomes(state, true).find((outcome) => notate(state, outcome) === text) ?? null;
}

/** A pit number as the notation counts it: 1 to 8 from the player's left. */
export function pitNumber(pit: number): number {
  return pit < FRONT ? pit + 1 : PITS - pit;
}

/**
 * The legal moves that start from one pit, grouped by the way the hand goes.
 * A group holds one move, or two when the player may stop at the house or play it.
 */
export function sidesAt(
  state: State,
  options: readonly Outcome[],
  pit: number,
): { side: Side; group: Outcome[] }[] {
  const sides: { side: Side; group: Outcome[] }[] = [];
  for (const outcome of options) {
    if (outcome.move.pit !== pit) continue;
    const hand = side(state, outcome);
    const found = sides.find((entry) => entry.side === hand);
    if (found) found.group.push(outcome);
    else sides.push({ side: hand, group: [outcome] });
  }
  return sides.sort((a, b) => a.side.localeCompare(b.side));
}
