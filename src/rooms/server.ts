import { createHash, randomBytes } from "node:crypto";

import type { Room } from "@/rooms/room";
import { type Store, store } from "@/rooms/store";

/** A game is kept for a day after the last thing that happened in it. */
export const KEEP_SECONDS = 86_400;
/** New games one address may start in an hour. */
export const NEW_GAMES_AN_HOUR = 30;

const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";

/** Eight characters that are easy to read aloud: no 0, 1, i, l or o. */
export const newId = () => Array.from(randomBytes(8), (byte) => LETTERS[byte % LETTERS.length]).join("");
export const newToken = () => randomBytes(16).toString("hex");
export const isId = (id: string) => /^[a-z2-9]{8}$/.test(id);

const key = (id: string) => `kete:room:${id}`;

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The answer when games by link cannot be played because nothing is set up to keep them. */
export const down = () => json({ error: "down" }, 503);

export async function load(from: Store, id: string): Promise<{ raw: string; room: Room } | null> {
  const raw = await from.get(key(id));
  return raw ? { raw, room: JSON.parse(raw) as Room } : null;
}

export const save = (to: Store, id: string, old: string | null, room: Room) =>
  to.swap(key(id), old, JSON.stringify(room), KEEP_SECONDS);

/** Whether this address has started too many games this hour. The address itself is not kept, only a hash of it. */
export async function tooMany(from: Store, request: Request): Promise<boolean> {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const who = createHash("sha256").update(address).digest("hex").slice(0, 16);
  return (await from.count(`kete:new:${who}`, 3600)) > NEW_GAMES_AN_HOUR;
}

/** The body of a request as an object, or an empty one if it is not JSON or is too long to be a move. */
export async function body(request: Request): Promise<Record<string, unknown>> {
  try {
    const text = await request.text();
    const value: unknown = text.length <= 500 ? JSON.parse(text) : null;
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export { store };
