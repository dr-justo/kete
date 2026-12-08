import { sidesAt } from "@/bao/notation";
import { inNamua, type Outcome, type Player, SOUTH, type State } from "@/bao/rules";
import type { Choices } from "@/components/board";

/**
 * The two arrows offered when a pit can be played either way. A player's
 * left is on the left of the screen only when the board is seen from that
 * player's side: seen from South, North's left is on the right.
 */
export function arrows(
  state: State,
  options: readonly Outcome[],
  pit: number,
  go: (group: readonly Outcome[]) => void,
  from: Player = SOUTH,
): Choices {
  const capture = inNamua(state) && options.some((outcome) => outcome.kind === "capture");
  return {
    player: state.turn,
    pit,
    options: sidesAt(state, options, pit).map(({ side, group }) => {
      const screen = (side === "L") === (state.turn === from) ? "left" : "right";
      return {
        screen,
        label: capture
          ? `Sow the captured seeds from the ${screen} end of the front row`
          : `Sow to the ${screen}`,
        onChoose: () => go(group),
      };
    }),
  };
}
