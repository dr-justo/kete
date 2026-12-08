import type { CSSProperties } from "react";

import { pitNumber } from "@/bao/notation";
import { FRONT, HOUSE, NORTH, PITS, type Player, SOUTH } from "@/bao/rules";

/** What is on the board at one moment: it may be the middle of a move. */
export type View = {
  readonly pits: readonly [readonly number[], readonly number[]];
  readonly store: readonly [number, number];
};

/** The seeds being carried, and the pit the hand is over. */
export type Hand = { readonly player: Player; readonly pit: number; readonly count: number };

export type Mark = { readonly player: Player; readonly pit: number; readonly kind: "held" | "hint" };
export type Tag = { readonly player: Player; readonly pit: number; readonly text: string };

export type Choices = {
  readonly player: Player;
  readonly pit: number;
  readonly options: readonly { screen: "left" | "right"; label: string; onChoose: () => void }[];
};

type Props = {
  view: View;
  label: string;
  hand?: Hand | null;
  /** The pits that can be played now, and whose they are. */
  pick?: { player: Player; pits: ReadonlySet<number> } | null;
  chosen?: number | null;
  choices?: Choices | null;
  marks?: readonly Mark[];
  tags?: readonly Tag[];
  /** Whether to show the seeds each player still has in hand. */
  trays?: boolean;
  /** Milliseconds a seed takes to drop, so that the hand keeps time with it. */
  pace?: number;
  /** Whose side the board is seen from: that player's rows are the near ones. South's, unless said. */
  from?: Player;
  onPick?: (pit: number) => void;
};

/**
 * Where a pit sits on the screen. Seen from South, row 0 is North's back
 * row; seen from North the board is turned half way round.
 */
export function cell(player: Player, pit: number, from: Player = SOUTH): { row: number; col: number } {
  const seen =
    player === SOUTH
      ? pit < FRONT
        ? { row: 2, col: pit }
        : { row: 3, col: PITS - 1 - pit }
      : pit < FRONT
        ? { row: 1, col: FRONT - 1 - pit }
        : { row: 0, col: pit - FRONT };
  return from === SOUTH ? seen : { row: 3 - seen.row, col: FRONT - 1 - seen.col };
}

/** Every pit in the order it is read on the screen, for each side the board can be seen from. */
const CELLS = ([SOUTH, NORTH] as const).map((from) =>
  ([NORTH, SOUTH] as const)
    .flatMap((player) =>
      Array.from({ length: PITS }, (_, pit) => ({ player, pit, ...cell(player, pit, from) })),
    )
    .sort((a, b) => a.row - b.row || a.col - b.col),
);

const centre = (player: Player, pit: number, from: Player): CSSProperties => {
  const { row, col } = cell(player, pit, from);
  return { left: `${(col + 0.5) * 12.5}%`, top: `${(row + 0.5) * 25}%` };
};

const NAMES = ["South", "North"] as const;
const GOLDEN_ANGLE = 2.39996;

/** Seeds lie in a pit the way sunflower seeds do, so that any number of them fills it evenly. */
function Seeds({ count, salt }: { count: number; salt: number }) {
  const spread = Math.max(count, 6);
  return Array.from({ length: count }, (_, k) => {
    const reach = 33 * Math.sqrt((k + 0.5) / spread);
    const angle = k * GOLDEN_ANGLE + salt;
    return (
      <i
        key={k}
        className="seed"
        data-tone={(k * 5 + salt) % 3}
        style={{
          left: `${(50 + reach * Math.cos(angle)).toFixed(1)}%`,
          top: `${(50 + reach * Math.sin(angle)).toFixed(1)}%`,
        }}
      />
    );
  });
}

function Tray({ player, count }: { player: Player; count: number }) {
  return (
    <div className="tray" role="img" aria-label={`${NAMES[player]} has ${count} seeds in hand`}>
      <span className="tray-groove">
        {Array.from({ length: count }, (_, k) => (
          <i
            key={k}
            className="seed"
            data-tone={(k + player) % 3}
            style={{ left: `${(((k + 0.5) / Math.max(count, 22)) * 100).toFixed(1)}%` }}
          />
        ))}
      </span>
      <span className="tray-count">{count}</span>
    </div>
  );
}

export function Board({
  view,
  label,
  hand,
  pick,
  chosen,
  choices,
  marks,
  tags,
  trays,
  pace = 150,
  from = SOUTH,
  onPick,
}: Props) {
  const far = from === SOUTH ? NORTH : SOUTH;
  return (
    <div className="board-frame" style={{ "--pace": `${pace}ms` } as CSSProperties}>
      <div className="board">
        {trays && <Tray player={far} count={view.store[far]} />}
        <div className="board-grid" role="group" aria-label={label}>
          {CELLS[from].map(({ player, pit, row, col }) => {
            const count = view.pits[player][pit];
            const open = pick?.player === player && pick.pits.has(pit);
            const mark = marks?.find((entry) => entry.player === player && entry.pit === pit);
            const house = pit === HOUSE;
            return (
              <button
                key={`${player}-${pit}`}
                type="button"
                className="pit"
                style={{ gridRow: row + 1, gridColumn: col + 1 }}
                disabled={!open}
                data-house={house || undefined}
                data-open={open || undefined}
                data-chosen={(open && chosen === pit) || undefined}
                data-mark={mark?.kind}
                data-under={(hand?.player === player && hand.pit === pit) || undefined}
                aria-label={`${NAMES[player]}, ${pit < FRONT ? "front" : "back"} row, pit ${pitNumber(pit)}${
                  house ? ", the house" : ""
                }: ${count} ${count === 1 ? "seed" : "seeds"}${mark?.kind === "held" ? ", held" : ""}`}
                onClick={() => onPick?.(pit)}
              >
                <span className="hollow">
                  <Seeds count={count} salt={player * PITS + pit} />
                </span>
                <span className="count" aria-hidden="true">
                  {count > 0 ? count : ""}
                </span>
              </button>
            );
          })}
          {tags?.map((tag) => (
            <span key={`${tag.player}-${tag.pit}`} className="tag" style={centre(tag.player, tag.pit, from)}>
              {tag.text}
            </span>
          ))}
          {hand && (
            <span className="hand" style={centre(hand.player, hand.pit, from)} aria-hidden="true">
              {hand.count}
            </span>
          )}
          {choices?.options.map((option, index) => (
            <button
              key={option.screen}
              autoFocus={index === 0}
              type="button"
              className="arrow"
              data-screen={option.screen}
              style={centre(choices.player, choices.pit, from)}
              aria-label={option.label}
              title={option.label}
              onClick={option.onChoose}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={option.screen === "left" ? "M14.5 5 7.5 12l7 7" : "M9.5 5l7 7-7 7"} />
              </svg>
            </button>
          ))}
        </div>
        {trays && <Tray player={from} count={view.store[from]} />}
      </div>
    </div>
  );
}
