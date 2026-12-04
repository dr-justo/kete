import { RECORD } from "@/bao/record";
import { Learn } from "@/components/learn";
import { Play } from "@/components/play";
import { Ref } from "@/components/ref";
import { Replay } from "@/components/replay";
import { type SourceKey, SOURCES } from "@/content/sources";

const LINKS = [
  { href: "#play", name: "Play" },
  { href: "#learn", name: "Learn" },
  { href: "#game", name: "A master game" },
  { href: "#notes", name: "Notes" },
];

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#4a2916" />
      <circle cx="16" cy="16" r="10.5" fill="#24120a" />
      <circle cx="12.2" cy="13.4" r="3.4" fill="#c6cdcf" />
      <circle cx="19.6" cy="12.8" r="3.4" fill="#aab3b6" />
      <circle cx="16.2" cy="19.6" r="3.4" fill="#d9dedf" />
    </svg>
  );
}

export function Bar() {
  return (
    <header className="bar">
      <div className="wrap bar-row">
        <a className="wordmark" href="#top" aria-label="Kete, to the top of the page">
          <Mark />
          Kete
        </a>
        <nav aria-label="Sections">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {link.name}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function Hero() {
  return (
    <section className="hero wrap" id="top">
      <p className="eyebrow">Bao la kiswahili</p>
      <div className="hero-row">
        <h1>The board game of the Swahili coast.</h1>
        <p className="lead">
          Four rows of eight pits and 64 seeds. Play Bao here against the computer, by the rules the masters
          of Zanzibar taught
          <Ref to={["voogt1995", "donkers"]} />, learn it in seven short lessons, or follow a championship
          game from 1994, seed by seed.
        </p>
      </div>
    </section>
  );
}

export function Table() {
  return (
    <section className="wrap section-play" id="play" aria-label="Play Bao">
      <Play />
    </section>
  );
}

export function Lessons() {
  return (
    <section className="band" id="learn">
      <div className="wrap">
        <header className="heading">
          <p className="eyebrow">Learn</p>
          <h2>From the first seed to a win, in seven lessons.</h2>
          <p>
            Each lesson is a position on the board. Read, then make the move it asks for, and the board plays
            it out one seed at a time.
          </p>
        </header>
        <Learn />
      </div>
    </section>
  );
}

export function Game() {
  return (
    <section className="band band-dark" id="game">
      <div className="wrap">
        <header className="heading">
          <p className="eyebrow">A master game</p>
          <h2>
            {RECORD.south} against {RECORD.north}, Zanzibar, 1994.
          </h2>
          <p>
            Their second match at the Zanzibar championship, played on {RECORD.date}. It lasted 30 minutes and
            10 seconds, and {RECORD.north}, as North, won
            <Ref to="donkers" />. Every move of the record is legal on this board, which is how its rules were
            checked.
          </p>
        </header>
        <Replay />
      </div>
    </section>
  );
}

const NOTES: readonly { title: string; text: string; refs: readonly SourceKey[] }[] = [
  {
    title: "Bao means board",
    text: "Bao is the Swahili word for a board, and for a board game. This one is played across East Africa, in Kenya, Tanzania, the Comoros, Malawi, Burundi and Rwanda among other places, and most of all among the Swahili of the Kenyan and Tanzanian coast.",
    refs: ["wikipedia"],
  },
  {
    title: "A poem dates it",
    text: "Early in the nineteenth century Muyaka bin Haji, a poet of Mombasa, composed a poem on Bao. Alex de Voogt has argued from the situations it describes that Muyaka's game is directly related to the one played today, which dates its rules almost a century before the oldest board known.",
    refs: ["voogt2003", "wikipedia"],
  },
  {
    title: "Taught, not written",
    text: "The rules were handed down by word of mouth, and differ from place to place. The ones used here were written down by Alex de Voogt between 1991 and 1995, with the help of Bao masters in Zanzibar, and later set out rule by rule for a computer by Jeroen Donkers.",
    refs: ["wikipedia", "nierse", "donkers"],
  },
  {
    title: "Masters and societies",
    text: "A master of the game is a bingwa, or a fundi. Tournaments are held in Tanzania, Zanzibar, Lamu and Malawi, and there are Bao societies in mainland Tanzania and Zanzibar, among them the Chama cha Bao, founded in 1966.",
    refs: ["wikipedia"],
  },
  {
    title: "Two games on one board",
    text: "Bao la kiswahili, Bao of the Swahili, is the full game. Bao la kujifunza, Bao for beginners, starts with every seed on the board, two to a pit, and leaves out the seeds in hand and the rules of the house.",
    refs: ["wikipedia"],
  },
  {
    title: "The square pit",
    text: "Many mancala games are played on four rows of eight pits. What marks a board as a Bao board is the square pit, the nyumba, and with it the rules that only Bao has.",
    refs: ["voogt2003", "wikipedia"],
  },
];

const WORDS: readonly { word: string; text: string; refs: readonly SourceKey[] }[] = [
  { word: "bao", text: "A board, and the game played on one.", refs: ["wikipedia"] },
  {
    word: "kete",
    text: "The seeds, 32 to a player. The glossary of de Voogt's thesis gives them as seeds of the mkomwe tree.",
    refs: ["nierse"],
  },
  { word: "shimo, mashimo", text: "A pit; pits.", refs: ["wikipedia"] },
  {
    word: "nyumba",
    text: "The house: the square pit, fifth from the left in a player's front row.",
    refs: ["donkers"],
  },
  { word: "kichwa", text: "A head: the pit at either end of the front row.", refs: ["nierse", "donkers"] },
  { word: "kimbi", text: "The pit next to a kichwa.", refs: ["donkers"] },
  {
    word: "namua",
    text: "The first stage of the game, in which the seeds in hand are brought onto the board, one each turn.",
    refs: ["donkers"],
  },
  {
    word: "mtaji",
    text: "The second stage, played with every seed on the board. Also a turn in which seeds are captured.",
    refs: ["donkers", "wikipedia"],
  },
  { word: "takasa", text: "To play without capturing. Also written takata.", refs: ["nierse"] },
  {
    word: "takasia",
    text: "A takasa that leaves the opponent unable to capture and one of their pits under threat. That pit may not be emptied on the next turn.",
    refs: ["nierse", "donkers"],
  },
  { word: "endelea", text: "Lifting the pit a sowing ended in, and sowing on.", refs: ["donkers"] },
  { word: "mkononi", text: "In hand: a win made while seeds are still in hand.", refs: ["nierse"] },
  { word: "bingwa, fundi", text: "A master of the game.", refs: ["wikipedia"] },
];

export function Notes() {
  return (
    <section className="band" id="notes">
      <div className="wrap">
        <header className="heading">
          <p className="eyebrow">Notes</p>
          <h2>A game older than its oldest board.</h2>
        </header>
        <div className="notes">
          {NOTES.map((note) => (
            <article key={note.title}>
              <h3>{note.title}</h3>
              <p>
                {note.text}
                <Ref to={note.refs} />
              </p>
            </article>
          ))}
        </div>

        <h3 className="subheading">The words of the game</h3>
        <dl className="words">
          {WORDS.map((entry) => (
            <div key={entry.word}>
              <dt lang="sw">{entry.word}</dt>
              <dd>
                {entry.text}
                <Ref to={entry.refs} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Sources() {
  return (
    <section className="band band-rule" id="sources">
      <div className="wrap sources">
        <div>
          <h2>Sources</h2>
          <ol>
            {SOURCES.map((source, index) => (
              <li key={source.key} id={`source-${index + 1}`}>
                {source.author},{" "}
                {"url" in source ? <a href={source.url}>{source.title}</a> : <i>{source.title}</i>}
                {"detail" in source && `, ${source.detail}`}.
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2>What is real here</h2>
          <ul>
            <li>
              The rules are de Voogt&rsquo;s, as Donkers set them out
              <Ref to="donkers" />. Where the written rules can be read in two ways, the reading used is the
              one under which the 1994 game plays through move for move. One game is not a referee: a Bao
              master may well find a position this board gets wrong.
            </li>
            <li>
              The opponent is a short program that looks one, three or eight turns ahead and counts seeds. Its
              three names are labels chosen for this site, not ranks in the game.
            </li>
            <li>
              The record of the 1994 game is as printed with Donkers&rsquo; rules. The sentence under each
              move is written by the program from the move itself.
            </li>
            <li>
              The board, the seeds and the sound are drawn and made in code. Nothing here is a photograph or a
              recording.
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <p>
          <span className="wordmark">
            <Mark />
            Kete
          </span>
          The seeds of Bao, and a place to play it.
        </p>
        <a href="#top">Back to the board</a>
      </div>
    </footer>
  );
}
