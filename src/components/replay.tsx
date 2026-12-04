"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { read } from "@/bao/notation";
import { RECORD } from "@/bao/record";
import { initial, type Outcome, SOUTH, type State } from "@/bao/rules";
import { Board } from "@/components/board";
import { useSowing, viewOf } from "@/components/use-sowing";

type Ply = { before: State; outcome: Outcome; text: string };

const PACE = 150;

/** The game, move by move, as the rules play it out. */
const GAME: readonly Ply[] = (() => {
  const plies: Ply[] = [];
  let state = initial("kiswahili");
  for (const text of RECORD.moves) {
    const outcome = read(state, text);
    if (!outcome) break;
    plies.push({ before: state, outcome, text });
    state = outcome.next;
  }
  return plies;
})();

const START = GAME[0].before;

/** What a move did, in a sentence, worked out from the move itself. */
function caption({ before, outcome }: Ply): string {
  const who = before.turn === SOUTH ? RECORD.south : RECORD.north;
  if (outcome.kind === "takasa") {
    return `${who} cannot capture, and plays a takasa${outcome.stop === "house" ? " that ends in the house" : ""}.`;
  }
  const takes = outcome.steps.filter((step) => step.type === "capture");
  const count = takes.reduce((sum, step) => sum + (step.type === "capture" ? step.count : 0), 0);
  const how = takes.length > 1 ? `, in ${takes.length} captures` : "";
  const house = outcome.move.house
    ? ", and plays the house"
    : outcome.stop === "house"
      ? ", and stops at the house"
      : "";
  return `${who} takes ${count} ${count === 1 ? "seed" : "seeds"}${how}${house}.`;
}

export function Replay() {
  const [ply, setPly] = useState(0);
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState(false);
  const { view, hand, sow, show } = useSowing(START);
  const list = useRef<HTMLOListElement>(null);
  const ended = ply >= GAME.length;
  const playing = running && !ended;

  const jump = (to: number) => {
    setRunning(false);
    setBusy(false);
    setPly(to);
    show(to === 0 ? START : GAME[to - 1].outcome.next);
  };

  const step = async () => {
    if (busy || ended) return;
    const { before, outcome } = GAME[ply];
    setBusy(true);
    if (await sow(viewOf(before), before.turn, outcome.steps, PACE)) {
      setPly(ply + 1);
      setBusy(false);
    }
  };

  const advance = useEffectEvent(() => void step());
  useEffect(() => {
    if (!playing || busy) return;
    const timer = setTimeout(() => advance(), 600);
    return () => clearTimeout(timer);
  }, [playing, busy, ply]);

  useEffect(() => {
    list.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [ply]);

  const rows = Array.from({ length: Math.ceil(GAME.length / 2) }, (_, row) => row);
  const last = ply > 0 ? GAME[ply - 1] : null;

  return (
    <div className="replay">
      <div className="table">
        <div className="seat">
          <span className="seat-name">{RECORD.north}</span>
          <span className="seat-seeds">North</span>
        </div>
        <Board view={view} hand={hand} label={`${RECORD.title}, after ${ply} moves`} trays pace={PACE} />
        <div className="seat">
          <span className="seat-name">{RECORD.south}</span>
          <span className="seat-seeds">South</span>
        </div>
      </div>

      <div className="panel">
        <div className="status" aria-live="polite">
          <p className="status-stage">
            {last ? `Move ${Math.ceil(ply / 2)} · ${last.text}` : "Before the first move"}
          </p>
          <p className="status-text">
            {last ? caption(last) : `${RECORD.south}, as South, plays first.`}
            {ended && ` Here ${RECORD.south} resigned.`}
          </p>
        </div>

        <div className="actions">
          <button
            type="button"
            className="button"
            data-kind="quiet"
            disabled={ply === 0}
            onClick={() => jump(0)}
          >
            Start
          </button>
          <button
            type="button"
            className="button"
            data-kind="quiet"
            disabled={ply === 0}
            onClick={() => jump(ply - 1)}
          >
            Back
          </button>
          <button type="button" className="button" disabled={ended} onClick={() => setRunning(!playing)}>
            {playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            className="button"
            data-kind="quiet"
            disabled={ended || busy}
            onClick={() => void step()}
          >
            Next
          </button>
        </div>

        <div className="moves">
          <h3>The record</h3>
          <ol ref={list} tabIndex={0} aria-label="The moves of the game" data-long>
            {rows.map((row) => (
              <li key={row}>
                <span>{row + 1}</span>
                {[row * 2, row * 2 + 1].map((at) => (
                  <button
                    key={at}
                    type="button"
                    aria-current={at === ply - 1 ? "step" : undefined}
                    aria-label={`Move ${row + 1}, ${at % 2 === 0 ? "South" : "North"}: ${GAME[at].text}`}
                    onClick={() => jump(at + 1)}
                  >
                    {GAME[at].text}
                  </button>
                ))}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
