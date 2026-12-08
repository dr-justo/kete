"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { Move, Player, Variant } from "@/bao/rules";
import type { RoomView } from "@/rooms/room";

/** Why a game by link cannot go on. */
export type Trouble = "full" | "gone" | "down" | "busy" | "apart";

export type Game = {
  id: string;
  /** The address to send to the other player. */
  link: string;
  seat: Player;
  variant: Variant;
  /** Whether a second player has taken North's seat. */
  joined: boolean;
  /** Every move made so far, this player's and the other's. */
  moves: readonly Move[];
  /** Whether the server could not be reached the last time it was tried. */
  late: boolean;
};

type Room =
  | { status: "off" }
  | { status: "opening" }
  | { status: "on"; game: Game }
  | { status: "failed"; trouble: Trouble };

const POLL_MS = 1500;
const RETRY_MS = 2000;

const onHash = (changed: () => void) => {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
};
/** The game a link points to: the eight characters after "#room=". */
const readHash = () => /^#room=([a-z2-9]{8})$/.exec(window.location.hash)?.[1] ?? null;
const noHash = () => null;

const linkTo = (id: string) => `${window.location.origin}${window.location.pathname}#room=${id}`;
const slot = (id: string) => `kete:room:${id}`;

/** The seat this browser was given in a game, if it has one. It is what lets a game survive a refresh. */
function recall(id: string): { seat: Player; token: string } | null {
  try {
    const kept = JSON.parse(localStorage.getItem(slot(id)) ?? "null") as { seat?: unknown; token?: unknown };
    return (kept?.seat === 0 || kept?.seat === 1) && typeof kept.token === "string"
      ? { seat: kept.seat, token: kept.token }
      : null;
  } catch {
    return null;
  }
}

function remember(id: string, seat: Player, token: string) {
  try {
    localStorage.setItem(slot(id), JSON.stringify({ seat, token }));
  } catch {
    // Without storage the game still works, until the page is refreshed.
  }
}

const post = (path: string, body: unknown) =>
  fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const troubleOf = (status: number): Trouble =>
  status === 404 ? "gone" : status === 429 ? "busy" : status === 409 ? "full" : "down";

/**
 * A game played by link: starting one, joining one from its address, hearing
 * of the other player's moves and sending this player's. `onEnter` is called
 * with the kind of game when one is entered, so that the board can be set.
 * While `idle` is true the server is not asked for news.
 */
export function useRoom(onEnter: (variant: Variant) => void, idle: boolean) {
  const [room, setRoom] = useState<Room>({ status: "off" });
  const linked = useSyncExternalStore(onHash, readHash, noHash);
  const token = useRef<string | null>(null);
  const latest = useRef(room);
  const entered = useRef(onEnter);
  useEffect(() => {
    latest.current = room;
    entered.current = onEnter;
  });

  const current = () => (latest.current.status === "on" ? latest.current.game : null);

  /** Changes the game that is on, if it is still the one meant. */
  const amend = useCallback((id: string, change: (game: Game) => Game) => {
    setRoom((old) =>
      old.status === "on" && old.game.id === id ? { status: "on", game: change(old.game) } : old,
    );
  }, []);

  const fail = useCallback((trouble: Trouble) => setRoom({ status: "failed", trouble }), []);

  const start = useCallback(async (variant: Variant) => {
    setRoom({ status: "opening" });
    try {
      const response = await post("/api/rooms", { variant });
      if (!response.ok) return setRoom({ status: "failed", trouble: troubleOf(response.status) });
      const made = (await response.json()) as { id: string; seat: Player; token: string };
      remember(made.id, made.seat, made.token);
      token.current = made.token;
      history.replaceState(null, "", `#room=${made.id}`);
      entered.current(variant);
      setRoom({
        status: "on",
        game: {
          id: made.id,
          link: linkTo(made.id),
          seat: made.seat,
          variant,
          joined: false,
          moves: [],
          late: false,
        },
      });
    } catch {
      setRoom({ status: "failed", trouble: "down" });
    }
  }, []);

  /** Comes back to a game this browser has a seat in, or takes the empty seat in one it has not. */
  const enter = useCallback(async (id: string) => {
    try {
      const mine = recall(id);
      const response = mine
        ? await fetch(`/api/rooms/${id}`, { cache: "no-store" })
        : await post(`/api/rooms/${id}`, { type: "join" });
      if (!response.ok) return setRoom({ status: "failed", trouble: troubleOf(response.status) });
      const found = (await response.json()) as RoomView & { seat?: Player; token?: string };
      const seat = mine?.seat ?? found.seat!;
      token.current = mine?.token ?? found.token!;
      if (!mine) remember(id, seat, token.current);
      entered.current(found.variant);
      // The link opens the page at its top: bring the board into view.
      document.getElementById("play")?.scrollIntoView();
      setRoom({
        status: "on",
        game: {
          id,
          link: linkTo(id),
          seat,
          variant: found.variant,
          joined: found.joined,
          moves: found.moves,
          late: false,
        },
      });
    } catch {
      setRoom({ status: "failed", trouble: "down" });
    }
  }, []);

  // An address that names a game opens it.
  useEffect(() => {
    if (!linked || current()?.id === linked) return;
    const timer = setTimeout(() => void enter(linked), 0);
    return () => clearTimeout(timer);
  }, [linked, enter]);

  const leave = useCallback(() => {
    token.current = null;
    if (readHash()) history.replaceState(null, "", window.location.pathname);
    setRoom({ status: "off" });
  }, []);

  // Ask for news while the game is on: the other player joining, and their moves.
  const id = room.status === "on" ? room.game.id : null;
  useEffect(() => {
    if (!id || idle) return;
    let stopped = false;
    const ask = async () => {
      const game = current();
      if (document.hidden || !game || game.id !== id) return;
      const from = game.moves.length;
      try {
        const response = await fetch(`/api/rooms/${id}?from=${from}`, { cache: "no-store" });
        if (stopped) return;
        if (response.status === 404) return fail("gone");
        if (!response.ok) throw new Error("no answer");
        const news = (await response.json()) as RoomView;
        amend(id, (old) => {
          // Moves made here since the question was asked are already in the list.
          const fresh = news.moves.slice(old.moves.length - from);
          return {
            ...old,
            joined: news.joined,
            late: false,
            moves: fresh.length ? [...old.moves, ...fresh] : old.moves,
          };
        });
      } catch {
        if (!stopped) amend(id, (old) => ({ ...old, late: true }));
      }
    };
    const timer = setInterval(() => void ask(), POLL_MS);
    const seen = () => void ask();
    document.addEventListener("visibilitychange", seen);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [id, idle, amend, fail]);

  /** Makes a move in the game: it is on this player's board at once, and sent until the server has it. */
  const send = useCallback(
    (ply: number, move: Move) => {
      const game = current();
      if (!game) return;
      const { id: to } = game;
      amend(to, (old) => ({ ...old, moves: [...old.moves.slice(0, ply), move] }));
      const attempt = async () => {
        if (current()?.id !== to) return;
        try {
          const response = await post(`/api/rooms/${to}`, { type: "move", token: token.current, ply, move });
          if (response.ok) return amend(to, (old) => ({ ...old, late: false }));
          if (response.status === 404) return fail("gone");
          if (response.status >= 500) throw new Error("no answer");
          // The server refused the move: the two boards no longer agree.
          fail("apart");
        } catch {
          amend(to, (old) => ({ ...old, late: true }));
          setTimeout(() => void attempt(), RETRY_MS);
        }
      };
      void attempt();
    },
    [amend, fail],
  );

  // An address names a game that has not been fetched yet: it is being opened.
  const status = room.status === "off" && linked ? "opening" : room.status;
  return {
    status,
    game: room.status === "on" ? room.game : null,
    trouble: room.status === "failed" ? room.trouble : null,
    start,
    leave,
    send,
    fail,
  };
}

export type RoomHandle = ReturnType<typeof useRoom>;
