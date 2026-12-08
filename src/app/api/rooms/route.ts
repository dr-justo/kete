import { isVariant, open } from "@/rooms/room";
import { body, down, json, newId, newToken, save, store, tooMany } from "@/rooms/server";

/** Starts a game by link. The one who starts it sits South. */
export async function POST(request: Request) {
  const kept = store();
  if (!kept) return down();
  const { variant } = await body(request);
  if (!isVariant(variant)) return json({ error: "variant" }, 400);
  try {
    if (await tooMany(kept, request)) return json({ error: "busy" }, 429);
    const token = newToken();
    for (let attempt = 0; attempt < 3; attempt++) {
      const id = newId();
      if (await save(kept, id, null, open(variant, token))) return json({ id, seat: 0, token }, 201);
    }
    return down();
  } catch {
    return down();
  }
}
