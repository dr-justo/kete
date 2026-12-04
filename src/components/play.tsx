"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

import { choose, type LevelId, LEVELS } from "@/bao/ai";
import { notate, pitNumber, side, sidesAt } from "@/bao/notation";
import {
  FRONT,
  initial,
  inNamua,
  NORTH,
  type Outcome,
  outcomes,
  play,
  type Player,
  seeds,
  SOUTH,
  type State,
  type Step,
  type Variant,
} from "@/bao/rules";
import { Board, type Mark } from "@/components/board";
import { arrows } from "@/components/choices";
import { Segment } from "@/components/segment";
import { useMove, useSowing } from "@/components/use-sowing";
import { knock } from "@/lib/sound";

type Opponent = LevelId | "friend";
type Entry = { before: State; text: string };

const VARIANTS = [
  { id: "kiswahili", name: "Bao la kiswahili", title: "The full game: 22 seeds each in hand, and a house" },
  { id: "kujifunza", name: "Bao la kujifunza", title: "The game to learn on: every seed on the board" },
] as const;

const OPPONENTS = [
  ...LEVELS.map((level) => ({ id: level.id, name: level.name, title: `The computer as ${level.gloss}` })),
  { id: "friend", name: "A friend", title: "Two players, taking turns on this screen" },
] as const;

const PACES = [
  { id: "slow", name: "Slow", ms: 300 },
  { id: "steady", name: "Steady", ms: 160 },
  { id: "quick", name: "Quick", ms: 70 },
] as const;

type PaceId = (typeof PACES)[number]["id"];

const heard = (step: Step) => knock(step.type !== "sow");

export function Play() {
  const [variant, setVariant] = useState<Variant>("kiswahili");
  const [opponent, setOpponent] = useState<Opponent>("fundi");
  const [state, setState] = useState<State>(() => initial("kiswahili"));
  const [log, setLog] = useState<readonly Entry[]>([]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [hint, setHint] = useState<{ pit: number; text: string } | null>(null);
  const [pace, setPace] = useState<PaceId>("steady");
  const [sound, setSound] = useState(false);
  const sowing = useSowing(state, sound ? heard : undefined);
  const mover = useMove(sowing);
  const moves = useRef<HTMLOListElement>(null);

  const ms = PACES.find((entry) => entry.id === pace)!.ms;
  const level = LEVELS.find((entry) => entry.id === opponent);
  const names = level ? (["You", level.name] as const) : (["South", "North"] as const);
  const over = state.winner !== null;
  const human = !level || state.turn === SOUTH;
  const waiting = !over && !mover.busy;

  const options = useMemo(() => (waiting && human ? outcomes(state, true) : []), [waiting, human, state]);
  const open = useMemo(() => new Set(options.map((outcome) => outcome.move.pit)), [options]);

  const commit = (before: State, made: Outcome) => {
    const settled = play(before, made.move);
    if (!settled) return;
    setLog((entries) => [...entries, { before, text: notate(before, made) }]);
    setState(settled.next);
    mover.rest();
  };

  const go = async (group: readonly Outcome[]) => {
    setChosen(null);
    setHint(null);
    const made = await mover.perform(state, group, ms);
    if (made) commit(state, made);
  };

  const pick = (pit: number) => {
    const sides = sidesAt(state, options, pit);
    if (sides.length === 1) void go(sides[0].group);
    else setChosen(chosen === pit ? null : pit);
  };

  const reply = useEffectEvent(() => {
    if (!level) return;
    const move = choose(state, level.depth);
    const outcome = move && play(state, move);
    if (outcome) void go([outcome]);
  });

  const thinking = Boolean(level) && waiting && state.turn === NORTH;
  useEffect(() => {
    if (!thinking) return;
    const timer = setTimeout(() => reply(), 650);
    return () => clearTimeout(timer);
  }, [thinking, state]);

  useEffect(() => {
    const list = moves.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [log]);

  const set = (to: State, entries: readonly Entry[]) => {
    setState(to);
    setLog(entries);
    setChosen(null);
    setHint(null);
    sowing.show(to);
    mover.rest();
  };

  const begin = (kind: Variant) => {
    setVariant(kind);
    set(initial(kind), []);
  };

  const undo = () => {
    let keep = log.length - 1;
    // Against the computer, go back to the player's own last move.
    while (level && keep > 0 && log[keep].before.turn !== SOUTH) keep--;
    if (keep >= 0) set(log[keep].before, log.slice(0, keep));
  };

  const suggest = () => {
    const move = choose(state, 4);
    const best =
      move && options.find((outcome) => outcome.move.dir === move.dir && outcome.move.pit === move.pit);
    if (!best) return;
    const { pit } = best.move;
    const row = pit < FRONT ? "front" : "back";
    const way = sidesAt(state, options, pit).length > 1 ? `, ${hand(state.turn, side(state, best))}` : "";
    setChosen(null);
    setHint({ pit, text: `Try pit ${pitNumber(pit)} of the ${row} row${way}.` });
  };

  const marks: Mark[] = [];
  if (waiting && state.held !== null) marks.push({ player: state.turn, pit: state.held, kind: "held" });
  if (waiting && hint) marks.push({ player: state.turn, pit: hint.pit, kind: "hint" });

  const rows: { number: number; south: string; north?: string }[] = [];
  log.forEach((entry, ply) => {
    if (ply % 2 === 0) rows.push({ number: ply / 2 + 1, south: entry.text });
    else rows[rows.length - 1].north = entry.text;
  });

  const total = [seeds(state, SOUTH), seeds(state, NORTH)] as const;

  return (
    <div className="play">
      <div className="table">
        <div className="seat">
          <span className="seat-name">{level ? level.name : "North"}</span>
          <span className="seat-seeds">{total[NORTH]} seeds</span>
        </div>
        <Board
          view={sowing.view}
          hand={sowing.hand}
          label="The Bao board, seen from South"
          trays={variant === "kiswahili"}
          pace={ms}
          pick={options.length > 0 ? { player: state.turn, pits: open } : null}
          chosen={chosen}
          choices={chosen === null ? null : arrows(state, options, chosen, (group) => void go(group))}
          marks={marks}
          onPick={pick}
        />
        <div className="seat">
          <span className="seat-name">{level ? "You" : "South"}</span>
          <span className="seat-seeds">{total[SOUTH]} seeds</span>
        </div>
        <div
          className="balance"
          role="img"
          aria-label={`Seeds held: South ${total[SOUTH]}, North ${total[NORTH]}`}
        >
          <span style={{ width: `${(total[SOUTH] / 64) * 100}%` }} />
        </div>
      </div>

      <div className="panel">
        <div className="status" aria-live="polite">
          <p className="status-stage">{stage(state, log.length)}</p>
          <p className="status-text">
            {describe({
              state,
              names,
              human,
              busy: mover.busy,
              asking: mover.asking,
              choosing: chosen !== null,
              capture: options.some((outcome) => outcome.kind === "capture"),
            })}
          </p>
          {waiting && hint && <p className="status-hint">{hint.text}</p>}
          {mover.asking && (
            <div className="status-actions">
              <button type="button" className="button" onClick={() => mover.decide(false)}>
                Stop at the house
              </button>
              <button type="button" className="button" data-kind="quiet" onClick={() => mover.decide(true)}>
                Play the house
              </button>
            </div>
          )}
        </div>

        <div className="actions">
          <button
            type="button"
            className="button"
            data-kind="quiet"
            disabled={log.length === 0}
            onClick={undo}
          >
            Take back
          </button>
          <button
            type="button"
            className="button"
            data-kind="quiet"
            disabled={options.length === 0}
            onClick={suggest}
          >
            Hint
          </button>
          <button
            type="button"
            className="button"
            data-kind="quiet"
            disabled={!mover.busy || mover.asking}
            onClick={sowing.hurry}
          >
            Skip
          </button>
          <button type="button" className="button" onClick={() => begin(variant)}>
            New game
          </button>
        </div>

        <div className="settings">
          <Segment label="Game" value={variant} options={VARIANTS} onChange={begin} />
          <Segment label="Against" value={opponent} options={OPPONENTS} onChange={setOpponent} />
          <Segment label="Pace" value={pace} options={PACES} onChange={setPace} />
          <Segment
            label="Sound"
            value={sound ? "on" : "off"}
            options={[
              { id: "off", name: "Off" },
              { id: "on", name: "On" },
            ]}
            onChange={(value) => setSound(value === "on")}
          />
        </div>

        <div className="moves">
          <h3>Moves</h3>
          {rows.length === 0 ? (
            <p className="moves-empty">South plays first. Moves are written down here as they are made.</p>
          ) : (
            <ol ref={moves} tabIndex={0} aria-label="The moves so far">
              {rows.map((row) => (
                <li key={row.number}>
                  <span>{row.number}</span>
                  <span>{row.south}</span>
                  <span>{row.north}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

/** A direction as it is seen on the screen, where North's left is on the right. */
function hand(player: Player, letter: "L" | "R"): string {
  return (letter === "L") === (player === SOUTH) ? "to the left" : "to the right";
}

function stage(state: State, plies: number): string {
  if (state.winner !== null) return `Game over · ${Math.ceil(plies / 2)} moves`;
  const move = `Move ${Math.floor(plies / 2) + 1}`;
  if (state.variant === "kujifunza") return `${move} · every seed on the board`;
  return state.store[0] + state.store[1] > 0
    ? `${move} · namua, seeds in hand`
    : `${move} · mtaji, hands empty`;
}

function describe({
  state,
  names,
  human,
  busy,
  asking,
  choosing,
  capture,
}: {
  state: State;
  names: readonly [string, string];
  human: boolean;
  busy: boolean;
  asking: boolean;
  choosing: boolean;
  capture: boolean;
}): string {
  const you = names[SOUTH] === "You";
  const mover = names[state.turn];

  if (state.winner !== null) {
    const loser = state.winner === SOUTH ? NORTH : SOUTH;
    const lost = you && loser === SOUTH;
    const bare = state.pits[loser].slice(0, FRONT).every((count) => count === 0);
    const won = you && state.winner === SOUTH ? "You have won" : `${names[state.winner]} has won`;
    const why = bare
      ? `${lost ? "your" : `${names[loser]}'s`} front row is empty`
      : `${lost ? "you have" : `${names[loser]} has`} no move left`;
    const inHand =
      state.store[0] + state.store[1] > 0 ? " A win with seeds still in hand is a win mkononi." : "";
    return `${won}: ${why}.${inHand}`;
  }
  if (asking) return "The last seed fell in the house. Stop there, or lift the house and sow on?";
  if (busy) return you && state.turn === SOUTH ? "Sowing." : `${mover} is sowing.`;
  if (!human) return `${mover} is thinking.`;

  const turn = you ? "Your turn." : `${mover} to play.`;
  if (choosing) {
    return `${turn} ${capture && inNamua(state) ? "Sow the captured seeds from which end?" : "Sow which way?"} Choose an arrow.`;
  }
  if (inNamua(state)) {
    return capture
      ? `${turn} Put a seed in a ringed pit to capture the seeds facing it.`
      : `${turn} Nothing can be captured: put a seed in a ringed pit, and that pit is sown.`;
  }
  if (capture) return `${turn} A capture must be made: sow a ringed pit.`;
  const held = state.held !== null ? " The barred pit is held, and may not be emptied this turn." : "";
  return `${turn} Nothing can be captured: sow a ringed pit.${held}`;
}
