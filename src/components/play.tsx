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
import { type RoomHandle, useRoom } from "@/components/use-room";
import { useMove, useSowing } from "@/components/use-sowing";
import { knock } from "@/lib/sound";

type Opponent = LevelId | "friend" | "link";
type Entry = { before: State; text: string };

const VARIANTS = [
  { id: "kiswahili", name: "Bao la kiswahili", title: "The full game: 22 seeds each in hand, and a house" },
  { id: "kujifunza", name: "Bao la kujifunza", title: "The game to learn on: every seed on the board" },
] as const;

const OPPONENTS = [
  ...LEVELS.map((level) => ({ id: level.id, name: level.name, title: `The computer as ${level.gloss}` })),
  { id: "friend", name: "A friend", title: "Two players, taking turns on this screen" },
  { id: "link", name: "By link", title: "Two players, each on their own screen" },
] as const;

const TROUBLES = {
  full: "This game already has two players.",
  gone: "This game is no longer there. A game is kept for a day after its last move.",
  down: "Playing by link is not available right now.",
  busy: "Too many games have been started from here in the last hour. Try again later.",
  apart: "The two boards no longer agree, so this game cannot go on.",
} as const;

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
  const over = state.winner !== null;

  const set = (to: State, entries: readonly Entry[]) => {
    setState(to);
    setLog(entries);
    setChosen(null);
    setHint(null);
    sowing.show(to);
    mover.rest();
  };

  const room = useRoom((kind) => {
    setVariant(kind);
    set(initial(kind), []);
  }, over);
  const { game } = room;

  const ms = PACES.find((entry) => entry.id === pace)!.ms;
  // A game by link is on when it was chosen here, or when the address names one.
  const linked = opponent === "link" || room.status !== "off";
  const against: Opponent = linked ? "link" : opponent;
  const level = linked ? undefined : LEVELS.find((entry) => entry.id === opponent);
  /** The player at this screen, when there is only one. */
  const me: Player | null = level ? SOUTH : game ? game.seat : null;
  const near = me === NORTH ? NORTH : SOUTH;
  const far = near === SOUTH ? NORTH : SOUTH;
  const names = level
    ? (["You", level.name] as const)
    : game
      ? game.seat === SOUTH
        ? (["You", "Your friend"] as const)
        : (["Your friend", "You"] as const)
      : (["South", "North"] as const);
  const human = linked ? Boolean(game?.joined) && state.turn === me : !level || state.turn === SOUTH;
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

  /** Plays a move out on the board. One made here in a game by link is sent to the other player. */
  const go = async (group: readonly Outcome[], theirs = false) => {
    setChosen(null);
    setHint(null);
    const ply = log.length;
    const made = await mover.perform(state, group, ms);
    if (!made) return;
    commit(state, made);
    if (game && !theirs) room.send(ply, made.move);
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

  /** Brings the board up to the moves the game by link holds. */
  const follow = useEffectEvent(() => {
    if (!game) return;
    const pending = game.moves.slice(log.length);
    if (pending.length === 1) {
      const outcome = play(state, pending[0]);
      if (outcome) void go([outcome], true);
      else room.fail("apart");
      return;
    }
    // More than one move behind is a game come back to: its position is set, not played out again.
    let at = state;
    const entries = [...log];
    for (const move of pending) {
      const outcome = play(at, move);
      if (!outcome) return room.fail("apart");
      entries.push({ before: at, text: notate(at, outcome) });
      at = outcome.next;
    }
    set(at, entries);
  });

  const behind = Boolean(game) && !mover.busy && game!.moves.length > log.length;
  useEffect(() => {
    if (!behind) return;
    const timer = setTimeout(() => follow(), 120);
    return () => clearTimeout(timer);
  }, [behind, state]);

  useEffect(() => {
    const list = moves.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [log]);

  const begin = (kind: Variant) => {
    // A new game leaves a game by link, and stays ready to start another.
    if (linked) {
      room.leave();
      setOpponent("link");
    }
    setVariant(kind);
    set(initial(kind), []);
  };

  const face = (to: Opponent) => {
    if (to === against) return;
    if (linked || to === "link") {
      room.leave();
      set(initial(variant), []);
    }
    setOpponent(to);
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
    const way =
      sidesAt(state, options, pit).length > 1 ? `, ${hand(state.turn, side(state, best), near)}` : "";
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
          <span className="seat-name">{names[far]}</span>
          <span className="seat-seeds">{total[far]} seeds</span>
        </div>
        <Board
          view={sowing.view}
          hand={sowing.hand}
          label={`The Bao board, seen from ${near === SOUTH ? "South" : "North"}`}
          from={near}
          trays={variant === "kiswahili"}
          pace={ms}
          pick={options.length > 0 ? { player: state.turn, pits: open } : null}
          chosen={chosen}
          choices={chosen === null ? null : arrows(state, options, chosen, (group) => void go(group), near)}
          marks={marks}
          onPick={pick}
        />
        <div className="seat">
          <span className="seat-name">{names[near]}</span>
          <span className="seat-seeds">{total[near]} seeds</span>
        </div>
        <div
          className="balance"
          role="img"
          aria-label={`Seeds held: South ${total[SOUTH]}, North ${total[NORTH]}`}
        >
          <span style={{ width: `${(total[near] / 64) * 100}%` }} />
        </div>
      </div>

      <div className="panel">
        <div className="status" aria-live="polite">
          <p className="status-stage">{stage(state, log.length)}</p>
          <p className="status-text">
            {describe({
              state,
              names,
              me,
              wait: linked
                ? !game
                  ? "Start a game by link, and send the link to a friend."
                  : game.joined
                    ? "Your friend to play."
                    : "Waiting for your friend to open the link."
                : null,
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

        {linked && <Invite room={room} onStart={() => void room.start(variant)} />}

        <div className="actions">
          <button
            type="button"
            className="button"
            data-kind="quiet"
            disabled={log.length === 0 || linked}
            onClick={undo}
          >
            Take back
          </button>
          <button
            type="button"
            className="button"
            data-kind="quiet"
            disabled={options.length === 0 || linked}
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
          <Segment label="Against" value={against} options={OPPONENTS} onChange={face} />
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

/** What a game by link needs said about it: how to start one, the link to send, or what went wrong. */
function Invite({ room, onStart }: { room: RoomHandle; onStart: () => void }) {
  const [copied, setCopied] = useState(false);
  const { status, game, trouble } = room;

  const copy = async () => {
    if (!game) return;
    try {
      await navigator.clipboard.writeText(game.link);
      setCopied(true);
    } catch {
      // Without the clipboard the link is still in the box, and in the address bar.
    }
  };

  return (
    <div className="invite" aria-live="polite">
      {status === "off" && (
        <>
          <p>Play a friend who is somewhere else. Start a game, send them the link, and you play South.</p>
          <button type="button" className="button" onClick={onStart}>
            Start a game by link
          </button>
        </>
      )}
      {status === "opening" && <p>Setting up the game.</p>}
      {trouble && (
        <>
          <p>{TROUBLES[trouble]}</p>
          <button type="button" className="button" data-kind="quiet" onClick={room.leave}>
            Start another
          </button>
        </>
      )}
      {game && !game.joined && (
        <>
          <p>Send this link to your friend. The game starts when they open it.</p>
          <div className="invite-link">
            <input
              type="text"
              readOnly
              value={game.link}
              aria-label="The link to this game"
              onFocus={(event) => event.target.select()}
            />
            <button type="button" className="button" onClick={copy}>
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        </>
      )}
      {game?.joined && (
        <p>
          You are playing {game.seat === SOUTH ? "South, who moved first" : "North, who moves second"}. The
          game is kept for a day after its last move, and this link brings you back to it.
        </p>
      )}
      {game?.late && <p className="invite-late">The connection dropped. Trying again.</p>}
    </div>
  );
}

/** A direction as it is seen on the screen: a player's left is on the left only from that player's side. */
function hand(player: Player, letter: "L" | "R", from: Player): string {
  return (letter === "L") === (player === from) ? "to the left" : "to the right";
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
  me,
  wait,
  human,
  busy,
  asking,
  choosing,
  capture,
}: {
  state: State;
  names: readonly [string, string];
  /** The player at this screen, when there is only one. */
  me: Player | null;
  /** What to say while this screen cannot move in a game by link. */
  wait: string | null;
  human: boolean;
  busy: boolean;
  asking: boolean;
  choosing: boolean;
  capture: boolean;
}): string {
  const mine = me === state.turn;
  const mover = names[state.turn];

  if (state.winner !== null) {
    const loser = state.winner === SOUTH ? NORTH : SOUTH;
    const lost = me === loser;
    const bare = state.pits[loser].slice(0, FRONT).every((count) => count === 0);
    const won = me === state.winner ? "You have won" : `${names[state.winner]} has won`;
    const why = bare
      ? `${lost ? "your" : `${names[loser]}'s`} front row is empty`
      : `${lost ? "you have" : `${names[loser]} has`} no move left`;
    const inHand =
      state.store[0] + state.store[1] > 0 ? " A win with seeds still in hand is a win mkononi." : "";
    return `${won}: ${why}.${inHand}`;
  }
  if (asking) return "The last seed fell in the house. Stop there, or lift the house and sow on?";
  if (busy) return mine ? "Sowing." : `${mover} is sowing.`;
  if (!human) return wait ?? `${mover} is thinking.`;

  const turn = mine ? "Your turn." : `${mover} to play.`;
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
