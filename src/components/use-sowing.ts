"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { Outcome, Player, State, Step } from "@/bao/rules";
import type { Hand, View } from "@/components/board";

export const viewOf = (state: State): View => ({ pits: state.pits, store: state.store });

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * What a board shows while a move is played out on it, one hand movement at a
 * time. `sow` resolves to false if another position was shown before it ended.
 */
export function useSowing(start: State, onStep?: (step: Step) => void) {
  const [view, setView] = useState<View>(() => viewOf(start));
  const [hand, setHand] = useState<Hand | null>(null);
  const run = useRef(0);
  const rush = useRef(false);
  const heard = useRef(onStep);
  useEffect(() => {
    heard.current = onStep;
  }, [onStep]);

  const show = useCallback((state: State) => {
    run.current++;
    setView(viewOf(state));
    setHand(null);
  }, []);

  const sow = useCallback(async (from: View, mover: Player, steps: readonly Step[], pace: number) => {
    const mine = ++run.current;
    rush.current = pace === 0;
    const other = mover === 0 ? 1 : 0;
    const pits: [number[], number[]] = [from.pits[0].slice(), from.pits[1].slice()];
    const store: [number, number] = [from.store[0], from.store[1]];
    let held = 0;
    for (const step of steps) {
      let player: Player = mover;
      if (step.type === "enter") {
        store[mover]--;
        pits[mover][step.pit]++;
      } else if (step.type === "lift") {
        pits[mover][step.pit] -= step.count;
        held = step.count;
      } else if (step.type === "capture") {
        player = other;
        pits[other][step.pit] -= step.count;
        held = step.count;
      } else {
        pits[mover][step.pit]++;
        held--;
      }
      if (rush.current) continue;
      setView({ pits: [pits[0].slice(), pits[1].slice()], store: [store[0], store[1]] });
      setHand({ player, pit: step.pit, count: held });
      heard.current?.(step);
      await pause(step.type === "sow" ? pace : pace * 2.2);
      if (run.current !== mine) return false;
    }
    setView({ pits, store });
    setHand(null);
    return true;
  }, []);

  /** Finishes the move being played out at once. */
  const hurry = useCallback(() => {
    rush.current = true;
  }, []);

  return { view, hand, show, sow, hurry };
}

export type Sowing = ReturnType<typeof useSowing>;

/**
 * Playing a chosen move out, including the one decision that can come in the
 * middle of it: whether to stop at the house or to play it.
 */
export function useMove(sowing: Sowing) {
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const answer = useRef<((through: boolean) => void) | null>(null);
  const { sow } = sowing;

  /**
   * `group` is one move, or the same move with and without playing the house.
   * Resolves to the move that was made, or null if it was abandoned.
   */
  const perform = useCallback(
    async (state: State, group: readonly Outcome[], pace: number): Promise<Outcome | null> => {
      const stopped = group.find((outcome) => !outcome.move.house) ?? group[0];
      const played = group.find((outcome) => outcome.move.house && outcome !== stopped);
      setBusy(true);
      if (!(await sow(viewOf(state), state.turn, stopped.steps, pace))) return null;
      if (!played) return stopped;
      setAsking(true);
      const through = await new Promise<boolean>((resolve) => {
        answer.current = resolve;
      });
      setAsking(false);
      if (!through) return stopped;
      const rest = played.steps.slice(stopped.steps.length);
      return (await sow(viewOf(stopped.next), state.turn, rest, pace)) ? played : null;
    },
    [sow],
  );

  const decide = useCallback((through: boolean) => {
    answer.current?.(through);
    answer.current = null;
  }, []);

  /** Call when the move is over, or when the board is set to another position. */
  const rest = useCallback(() => {
    answer.current = null;
    setBusy(false);
    setAsking(false);
  }, []);

  return { busy, asking, perform, decide, rest };
}
