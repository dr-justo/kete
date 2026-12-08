import { add, isMove, join, type Refusal, view } from "@/rooms/room";
import { body, down, isId, json, load, newToken, save, store } from "@/rooms/server";

type Context = { params: Promise<{ id: string }> };

const gone = () => json({ error: "gone" }, 404);

const STATUS: Record<Refusal, number> = {
  seat: 403,
  alone: 409,
  over: 409,
  turn: 409,
  behind: 409,
  illegal: 422,
};

/** The moves of a game from `?from=` onwards, and whether a second player has joined. */
export async function GET(request: Request, { params }: Context) {
  const kept = store();
  if (!kept) return down();
  const { id } = await params;
  if (!isId(id)) return gone();
  const from = Number(new URL(request.url).searchParams.get("from") ?? 0);
  try {
    const found = await load(kept, id);
    return found ? json(view(found.room, Number.isInteger(from) ? from : 0)) : gone();
  } catch {
    return down();
  }
}

/** Takes the empty seat (`{ type: "join" }`) or makes a move (`{ type: "move", token, ply, move }`). */
export async function POST(request: Request, { params }: Context) {
  const kept = store();
  if (!kept) return down();
  const { id } = await params;
  if (!isId(id)) return gone();
  const sent = await body(request);
  try {
    // Tried again if another request changed the game in between.
    for (let attempt = 0; attempt < 3; attempt++) {
      const found = await load(kept, id);
      if (!found) return gone();
      const { raw, room } = found;

      if (sent.type === "join") {
        const token = newToken();
        const joined = join(room, token);
        if (!joined) return json({ error: "full" }, 409);
        if (await save(kept, id, raw, joined)) return json({ seat: 1, token, ...view(joined) });
        continue;
      }

      if (sent.type !== "move" || !isMove(sent.move) || !Number.isInteger(sent.ply)) {
        return json({ error: "request" }, 400);
      }
      const next = add(room, sent.token, sent.ply as number, sent.move);
      if (typeof next === "string") return json({ error: next, plies: room.moves.length }, STATUS[next]);
      if (next === room || (await save(kept, id, raw, next))) return json({ plies: next.moves.length });
    }
    return json({ error: "behind" }, 409);
  } catch {
    return down();
  }
}
