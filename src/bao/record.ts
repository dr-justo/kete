/**
 * A championship game, as recorded in Zanzibar and printed with H. H. L. M.
 * Donkers' rules. South resigned after North's twenty-sixth move.
 */
export const RECORD = {
  title: "Ramadhan versus Kijumbe, second match",
  south: "Ramadhan",
  north: "Kijumbe",
  place: "Zanzibar",
  date: "17 October 1994",
  event: "Zanzibar championship",
  moves: (
    "7L* 5R 6R* 6R* 7R* 8L* 8R* 6R* 5R* 8L* 7R* 6R* 6R* 8L* 7R* 6R* 8R* 7 5L* 5L 3R 1 5R 7R* 8 2 8 2 " +
    "3R* 5R> 5R 3L 8 6R 4R 7 5R 8 5R 7 7 6L 2 8 B2L b7R A7L b8R A3R a6L A7L a6L"
  ).split(" "),
} as const;
