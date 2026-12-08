/**
 * Where games by link are kept between requests: a Redis database reached
 * over HTTPS when one is set up, and the server's own memory while developing.
 * Every game is one string under one key, replaced whole.
 */
export type Store = {
  get(key: string): Promise<string | null>;
  /**
   * Writes `next` only if the key still holds `old` (null: only if it holds
   * nothing), so that two requests arriving together cannot both win.
   */
  swap(key: string, old: string | null, next: string, seconds: number): Promise<boolean>;
  /** Adds one to a counter that is forgotten after `seconds`, and returns it. */
  count(key: string, seconds: number): Promise<number>;
};

const SWAP = `if redis.call('GET', KEYS[1]) == ARGV[1] then redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3]) return 1 end return 0`;

/** Upstash Redis over its REST interface: one command per request, as a JSON array. */
export function redis(url: string, token: string): Store {
  const run = async (command: (string | number)[]) => {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(command),
      cache: "no-store",
    });
    const body = (await response.json()) as { result?: unknown; error?: string };
    if (!response.ok || body.error) throw new Error(body.error ?? `store answered ${response.status}`);
    return body.result;
  };
  return {
    get: async (key) => ((await run(["GET", key])) as string | null) ?? null,
    swap: async (key, old, next, seconds) =>
      old === null
        ? (await run(["SET", key, next, "NX", "EX", seconds])) === "OK"
        : (await run(["EVAL", SWAP, 1, key, old, next, seconds])) === 1,
    count: async (key, seconds) => {
      const total = (await run(["INCR", key])) as number;
      if (total === 1) await run(["EXPIRE", key, seconds]);
      return total;
    },
  };
}

/** The same thing in memory, for development and for tests. It forgets everything when the server stops. */
export function memory(now: () => number = Date.now): Store {
  const kept = new Map<string, { value: string; until: number }>();
  const read = (key: string) => {
    const entry = kept.get(key);
    if (entry && entry.until <= now()) kept.delete(key);
    return kept.get(key)?.value ?? null;
  };
  return {
    get: async (key) => read(key),
    swap: async (key, old, next, seconds) => {
      if (read(key) !== old) return false;
      kept.set(key, { value: next, until: now() + seconds * 1000 });
      return true;
    },
    count: async (key, seconds) => {
      const total = Number(read(key) ?? 0) + 1;
      kept.set(key, { value: String(total), until: kept.get(key)?.until ?? now() + seconds * 1000 });
      return total;
    },
  };
}

const shared = globalThis as { keteStore?: Store };

/** The store this server uses, or null when it is in production with none set up. */
export function store(): Store | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return (shared.keteStore ??= redis(url, token));
  if (process.env.NODE_ENV === "production") return null;
  return (shared.keteStore ??= memory());
}
