import { initial, NORTH, position, SOUTH, type State } from "@/bao/rules";
import type { Tag } from "@/components/board";
import type { SourceKey } from "@/content/sources";

export type Lesson = {
  id: string;
  title: string;
  body: readonly { text: string; refs?: readonly SourceKey[] }[];
  state: State;
  tags?: readonly Tag[];
  task?: {
    ask: string;
    /** The moves the lesson is after, in notation. */
    want: readonly string[];
    /** Said when another legal move is tried. */
    nudge: string;
    /** What happened, by the move that was played. */
    after: Readonly<Record<string, string>>;
  };
};

const opening = initial("kiswahili");

export const LESSONS: readonly Lesson[] = [
  {
    id: "board",
    title: "The board",
    body: [
      {
        text: "Bao is played on four rows of eight pits, mashimo. The two rows nearest you are yours, and each player has 32 seeds, kete.",
        refs: ["wikipedia", "donkers"],
      },
      {
        text: "The row that meets your opponent's is your front row. In it, the square pit is the nyumba, the house; the pit at each end is a kichwa, and the pit next to each kichwa is a kimbi.",
        refs: ["donkers"],
      },
      {
        text: "This is how the full game begins: six seeds in each house, two in each of the next two pits to its right, and 22 seeds in each player's hand.",
        refs: ["donkers"],
      },
    ],
    state: opening,
    tags: [
      { player: SOUTH, pit: 0, text: "kichwa" },
      { player: SOUTH, pit: 1, text: "kimbi" },
      { player: SOUTH, pit: 4, text: "nyumba" },
      { player: SOUTH, pit: 6, text: "kimbi" },
      { player: SOUTH, pit: 7, text: "kichwa" },
      { player: NORTH, pit: 4, text: "nyumba" },
    ],
  },
  {
    id: "sowing",
    title: "Sowing",
    body: [
      {
        text: "To sow, lift every seed from one of your pits and drop them one at a time into the pits that follow, clockwise or anticlockwise around your own two rows.",
        refs: ["donkers"],
      },
      {
        text: "If the last seed drops into a pit that already holds seeds, lift that whole pit and sow on the same way. This carrying on is called endelea. The move ends when a last seed drops into an empty pit.",
        refs: ["donkers"],
      },
    ],
    state: position(`
      0 0 0 0 0 0 0 0
      0 0 0 0 0 0 0 3
      0 0 3 0 0 2 0 0
      0 0 0 0 0 0 0 0`),
    task: {
      ask: "Sow the pit of three seeds to the right.",
      want: ["A3R*"],
      nudge: "That is a legal move too. For this lesson, sow the three seeds to the right.",
      after: {
        "A3R*":
          "The third seed dropped into the pit of two, so its three seeds were lifted and sown on, round the corner into the back row. The last of them fell into an empty pit, and there the move ended.",
      },
    },
  },
  {
    id: "capture",
    title: "Capturing",
    body: [
      {
        text: "A capture is made when the last seed of a sowing drops into an occupied pit of your front row and the pit facing it holds seeds. Those seeds become yours: take them and sow them along your front row, starting from a kichwa.",
        refs: ["donkers"],
      },
      {
        text: "A capture that can be made must be made. In this position, taken from Rob Nierse's account of the rules, there are two.",
        refs: ["nierse"],
      },
    ],
    state: position(`
      0 0 0 0 0 0 0 0
      0 0 0 0 5 6 0 0
      0 3 0 0 4 1 0 0
      0 9 0 0 0 0 0 0`),
    task: {
      ask: "Capture: sow the three seeds to the right, or the nine in the back row to the right.",
      want: ["A2R", "B2R"],
      nudge: "Sow either pit to the right: only those two moves capture.",
      after: {
        A2R: "The third seed fell in the pit of four, which faces five. The five were taken and, since the move was travelling clockwise, sown clockwise from the left kichwa. The last of them landed back in the same pit, which was lifted and sown on.",
        B2R: "The nine seeds ran along the back row and round the corner into the front, the last one dropping in the pit that faces six. The six were taken and sown from the right kichwa, because the move was travelling anticlockwise.",
      },
    },
  },
  {
    id: "namua",
    title: "Seeds in hand",
    body: [
      {
        text: "In the full game, Bao la kiswahili, only ten of your seeds start on the board. Every turn begins by putting one seed from your hand into an occupied pit of your front row. This first stage of the game is called namua.",
        refs: ["donkers", "wikipedia"],
      },
      {
        text: "If the pit you choose faces seeds, you capture them at once, and you choose which kichwa to sow them from. Only when you capture from a kichwa or a kimbi is there no choice: it must be the nearer end.",
        refs: ["donkers"],
      },
    ],
    state: position(
      `
      0 0 0 0 0 0 0 0
      0 2 3 6 0 0 1 0
      0 0 1 0 6 2 2 0
      0 0 0 0 0 0 0 0`,
      { store: [21, 20], house: [true, true] },
    ),
    task: {
      ask: "Put a seed in the third pit, then choose the left arrow to sow the capture from the left kichwa.",
      want: ["3L"],
      nudge: "That is a legal move too. For this lesson, choose the third pit and then the left arrow.",
      after: {
        "3L": "Three seeds were taken and sown from the left kichwa. The third landed on your own seeds, so that pit was lifted and sown on, and then the next, until a last seed fell into an empty pit.",
      },
    },
  },
  {
    id: "takasa",
    title: "When nothing can be captured",
    body: [
      {
        text: "If none of your occupied pits faces seeds, you play a takasa: put your seed into an occupied pit of the front row, then lift that pit and sow it either way. Nothing is captured for the rest of the turn.",
        refs: ["donkers", "nierse"],
      },
      {
        text: "Every game opens with one, since at the start no occupied pit faces another. A house holding six seeds or more is not sown in a takasa, unless it is the only pit you have, and then only two of its seeds are lifted.",
        refs: ["donkers"],
      },
    ],
    state: opening,
    task: {
      ask: "Open the game: put a seed in either pit of two, and sow it.",
      want: ["6R*", "6L*", "7R*", "7L*"],
      nudge: "Choose one of the two pits of two.",
      after: {
        "6R*":
          "Three seeds sown, and the turn passes. In the championship game further down this page, Ramadhan opened with the pit next to this one, sown to the left.",
        "6L*":
          "Three seeds sown, and the turn passes. In the championship game further down this page, Ramadhan opened with the pit next to this one, sown to the left.",
        "7R*":
          "Three seeds sown, and the turn passes. In the championship game further down this page, Ramadhan opened from this same pit, but sown to the left.",
        "7L*":
          "Three seeds sown, and the turn passes. This is the very move Ramadhan opened with in the championship game further down this page.",
      },
    },
  },
  {
    id: "house",
    title: "The house",
    body: [
      {
        text: "The nyumba is special for as long as you own it and it holds six seeds or more. A takasa that ends in it stops there.",
        refs: ["donkers"],
      },
      {
        text: "A capturing move that ends in it gives you a choice: stop, or play the house, lifting all of its seeds and sowing on. Once a house has been emptied or captured it is an ordinary pit for the rest of the game.",
        refs: ["donkers", "wikipedia"],
      },
    ],
    state: position(
      `
      0 0 0 0 0 0 0 0
      0 0 4 6 0 0 0 1
      0 0 1 0 6 0 0 0
      0 0 0 0 0 0 0 0`,
      { store: [25, 21], house: [true, true] },
    ),
    task: {
      ask: "Put a seed in the third pit and choose the right arrow. The last captured seed lands in your house: then decide.",
      want: ["3R", "3R>"],
      nudge: "That is a legal move too. For this lesson, choose the third pit and then the right arrow.",
      after: {
        "3R": "You stopped. The house now holds seven seeds, and it is still yours.",
        "3R>":
          "You played the house: its seven seeds were sown on, anticlockwise, down into the back row. From now on it is an ordinary pit.",
      },
    },
  },
  {
    id: "winning",
    title: "Winning",
    body: [
      {
        text: "You win by emptying your opponent's front row, or by leaving them without a legal move. The rules have no draw.",
        refs: ["donkers", "nierse"],
      },
      {
        text: "A win made while seeds are still in hand has a name of its own: mkononi, in hand.",
        refs: ["nierse"],
      },
    ],
    state: position(
      `
      5 4 3 0 6 2 4 3
      0 0 2 0 0 0 0 0
      2 0 1 4 0 3 0 2
      3 2 0 4 1 0 5 2`,
      { store: [3, 3] },
    ),
    task: {
      ask: "North has two seeds left in the front row. Take them.",
      want: ["3L", "3R"],
      nudge: "Put a seed in the third pit, the one facing the two seeds.",
      after: {
        "3L": "The front row facing you is empty, so the game ended there, in the middle of the move and with seeds still in your hand: a win mkononi.",
        "3R": "The front row facing you is empty, so the game ended there, in the middle of the move and with seeds still in your hand: a win mkononi.",
      },
    },
  },
];
