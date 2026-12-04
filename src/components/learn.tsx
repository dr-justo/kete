"use client";

import { useMemo, useState } from "react";

import { notate, sidesAt } from "@/bao/notation";
import { type Outcome, outcomes } from "@/bao/rules";
import { Board } from "@/components/board";
import { arrows } from "@/components/choices";
import { Ref } from "@/components/ref";
import { useMove, useSowing } from "@/components/use-sowing";
import { type Lesson, LESSONS } from "@/content/lessons";

const PACE = 260;

export function Learn() {
  const [index, setIndex] = useState(0);
  const lesson = LESSONS[index];
  return (
    <div className="learn">
      <ol className="learn-steps">
        {LESSONS.map((entry, at) => (
          <li key={entry.id}>
            <button
              type="button"
              aria-current={at === index ? "step" : undefined}
              onClick={() => setIndex(at)}
            >
              <span>{at + 1}</span>
              {entry.title}
            </button>
          </li>
        ))}
      </ol>
      <LessonView
        key={lesson.id}
        lesson={lesson}
        number={index + 1}
        onNext={index + 1 < LESSONS.length ? () => setIndex(index + 1) : undefined}
      />
    </div>
  );
}

function LessonView({ lesson, number, onNext }: { lesson: Lesson; number: number; onNext?: () => void }) {
  const { state, task } = lesson;
  const sowing = useSowing(state);
  const mover = useMove(sowing);
  const [chosen, setChosen] = useState<number | null>(null);
  const [made, setMade] = useState<string | null>(null);
  const [nudged, setNudged] = useState(false);

  const options = useMemo(() => (task ? outcomes(state, true) : []), [state, task]);
  const open = useMemo(() => new Set(options.map((outcome) => outcome.move.pit)), [options]);
  const asked = task && made === null && !mover.busy;

  const go = async (group: readonly Outcome[]) => {
    setChosen(null);
    const wanted = group.some((outcome) => task?.want.includes(notate(state, outcome)));
    setNudged(!wanted);
    if (!wanted) return;
    const outcome = await mover.perform(state, group, PACE);
    if (!outcome) return;
    setMade(notate(state, outcome));
    mover.rest();
  };

  const pick = (pit: number) => {
    const sides = sidesAt(state, options, pit);
    if (sides.length === 1) void go(sides[0].group);
    else setChosen(chosen === pit ? null : pit);
  };

  const again = () => {
    sowing.show(state);
    mover.rest();
    setMade(null);
    setChosen(null);
    setNudged(false);
  };

  return (
    <article className="lesson">
      <div className="lesson-text">
        <p className="eyebrow">
          Lesson {number} of {LESSONS.length}
        </p>
        <h3>{lesson.title}</h3>
        {lesson.body.map((paragraph) => (
          <p key={paragraph.text}>
            {paragraph.text}
            {paragraph.refs && <Ref to={paragraph.refs} />}
          </p>
        ))}
      </div>
      <div className="lesson-task" aria-live="polite">
        {task && made === null && !mover.asking && (
          <p className="lesson-ask">
            <span>Your move</span>
            {nudged ? task.nudge : task.ask}
          </p>
        )}
        {mover.asking && (
          <>
            <p className="lesson-ask">
              <span>Your choice</span>
              The last seed fell in your house.
            </p>
            <div className="status-actions">
              <button type="button" className="button" onClick={() => mover.decide(false)}>
                Stop at the house
              </button>
              <button type="button" className="button" data-kind="quiet" onClick={() => mover.decide(true)}>
                Play the house
              </button>
            </div>
          </>
        )}
        {task && made !== null && (
          <p className="lesson-ask" data-done>
            <span>What happened</span>
            {task.after[made]}
          </p>
        )}
        <div className="status-actions">
          {task && made !== null && (
            <button type="button" className="button" data-kind="quiet" onClick={again}>
              Again
            </button>
          )}
          {onNext && (!task || made !== null) && (
            <button type="button" className="button" onClick={onNext}>
              Next lesson
            </button>
          )}
          {!onNext && made !== null && (
            <a className="button" href="#play">
              Play a game
            </a>
          )}
        </div>
      </div>
      <div className="lesson-board">
        <Board
          view={sowing.view}
          hand={sowing.hand}
          label={`Lesson ${number}: ${lesson.title}`}
          trays={state.store[0] + state.store[1] > 0}
          pace={PACE}
          pick={asked ? { player: state.turn, pits: open } : null}
          chosen={chosen}
          choices={chosen === null ? null : arrows(state, options, chosen, (group) => void go(group))}
          tags={lesson.tags}
          onPick={pick}
        />
      </div>
    </article>
  );
}
