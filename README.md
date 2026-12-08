# Kete

Bao, the board game of the Swahili coast, to play in a browser against the computer. Four rows of eight pits and 64 seeds, by the rules the masters of Zanzibar taught, with seven short lessons and a championship game from 1994 to play through. Kete is the Swahili word for the seeds.

![The home page: a carved wooden Bao board part of the way through a game, with the state of the game and its settings beside it](docs/home.jpg)

## What is in it

- **The game.** Bao la kiswahili, the full game, with its 22 seeds a side in hand, its house and its two stages; and Bao la kujifunza, the simpler game that beginners learn on. Legal pits are ringed, every move is played out one seed at a time, and the moves are written down in the notation the game's masters use.
- **Three opponents.** The computer looks one, three or eight turns ahead. Or two people can take turns on the same screen.
- **A friend by link.** Start a game, send the link, and play someone who is somewhere else, each on your own screen. The one who joins plays North and sees the board from North's side. The game is kept for a day after its last move, and the link brings either player back to it.
- **Seven lessons.** The board, sowing, capturing, seeds in hand, playing without a capture, the house and winning. Each is a position to make a move in, and the board shows what the move does.
- **A master game.** Ramadhan against Kijumbe at the Zanzibar championship on 17 October 1994, all 52 moves, to step through or watch.
- **Notes and sources.** Where the game comes from, the words it uses, what on the site is real, and the five sources.

![The master game, part of the way through, on a dark page: the board with seeds spread across both sides, and the record of moves beside it](docs/game.jpg)

## How it is built

**The rules** are one file with no dependencies, `src/bao/rules.ts`. A position is plain data, and `outcomes(state)` returns every legal move together with the position it leads to and the hand movements that get there: a seed entered, a pit lifted, a pit captured, a seed dropped. The interface, the opponent, the lessons and the replay are all built on that one function. The rules follow H. H. L. M. Donkers' "Zanzibar Bao Rules for the Computer", which sets out Alex de Voogt's transcription rule by rule, and the comments carry his rule numbers.

**The rules were checked against a real game.** Donkers printed the record of a championship game with his rules. A test replays it and requires every one of its 52 moves to be legal, with the right marks for a move without capture and for a house that is played. Where the written rules can be read in two ways, the reading used is the one under which that game plays through. The same record is the game on the page.

**The opponent** is a plain look-ahead, `src/bao/ai.ts`: negamax with alpha-beta pruning to a fixed depth, judging positions by the seeds each side holds. The same position always gets the same move. Bao turns are long but few are legal at a time, so even eight turns ahead takes a few hundredths of a second and needs no worker.

**The board** is HTML and CSS: 32 buttons in a grid, so it works from the keyboard and reads out to a screen reader as rows, pits and seed counts. The wood grain is an SVG noise filter, and the seeds are laid out in each pit the way sunflower seeds are, by the golden angle, so any number of them fills it evenly.

**A move is animated from data.** The rules return each move as a list of steps, and one hook plays a list out with a timer, moving a counter that shows the seeds in hand. The one decision that can fall in the middle of a move, whether to stop at the house or play it, pauses the list and waits.

**The lessons** are positions in a text diagram, four lines of eight numbers, next to the moves they ask for. Tests check that every move a lesson asks for is legal, and that what the lesson says will happen is what the rules do.

**A game by link is kept by the server, which plays it too.** `src/rooms/room.ts` holds what a game between two screens is: who sits where, the moves, and the position. Every move a browser sends goes through the same `play` the page uses, so a move that is out of turn or against the rules is refused and neither player has to take the other's word for a position. Each seat has a secret that only its browser holds. A game is one string in Redis, written only over the copy the server last read, so two requests arriving together cannot both win; `src/rooms/store.ts` talks to Upstash Redis with `fetch`, and uses the server's memory while developing. The browser asks for news every second and a half, and a move made here is shown at once and sent until the server has it.

**Motion** is switched off for visitors who ask for reduced motion. The seeds still move one at a time, without the easing.

## Running it

Requires Node 22.18 or later.

```bash
npm install
npm run dev
```

| Script              | What it does            |
| ------------------- | ----------------------- |
| `npm run dev`       | Development server      |
| `npm run build`     | Production build        |
| `npm test`          | Unit tests (Vitest)     |
| `npm run lint`      | ESLint                  |
| `npm run typecheck` | Route types, then `tsc` |
| `npm run format`    | Prettier                |

A game by link needs somewhere to be kept. In development it is the server's memory, and nothing has to be set up. In production it is an Upstash Redis database, read from `KV_REST_API_URL` and `KV_REST_API_TOKEN` (the names Vercel gives them) or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Without one, the rest of the site works and the page says that playing by link is not available.

The tests replay the 1994 game, check each rule on a small position of its own, play 300 random games to see that all 64 seeds stay in play and that a held pit is never offered, check each lesson against the rules, check that the opponent takes a win when one is there and plays better the further it looks, and put a game by link through its rules: who may move and when, the 1994 game played through a room, and a game played to its end.

## Layout

```
src/bao/          the rules, the notation, the opponent, the 1994 record
src/rooms/        a game by link: its rules, and where it is kept
src/content/      the lessons and the sources
src/components/   the board, the game, the lessons, the replay, the page sections
src/app/          the page, and the two routes a game by link uses
tests/            unit tests
```

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Vitest.

## Sources

1. Alexander J. de Voogt, _Limits of the Mind: Towards a Characterisation of Bao Mastership_, doctoral thesis, Research School CNWS, Leiden, 1995. Out of print: used here through the two accounts of its rules that follow
2. H. H. L. M. Donkers, [Zanzibar Bao Rules for the Computer](https://web.archive.org/web/20110724171751/http://www.fdg.unimaas.nl/educ/donkers/games/Bao/rules.html), Universiteit Maastricht, 5 September 2001, with the record of the 1994 game. Archived copy
3. Rob Nierse, [Bao](http://www.gamecabinet.com/rules/Bao.html), The Game Cabinet: rules, worked diagrams and the glossary from de Voogt's thesis
4. Alexander J. de Voogt, [Muyaka's poetry in the history of Bao](https://doi.org/10.1017/S0041977X03000053), Bulletin of the School of Oriental and African Studies 66 (1), 2003, pages 61 to 65
5. Wikipedia contributors, [Bao (game)](<https://en.wikipedia.org/wiki/Bao_(game)>), read in December 2026

## Licence

The code is under the [MIT Licence](LICENSE).
