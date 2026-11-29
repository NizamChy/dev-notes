"use client";

import { useState } from "react";
import type { QuizQuestion } from "@/lib/content";

export function Quiz({ questions }: { questions: QuizQuestion[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));

  const answered = picked.filter((p) => p !== null).length;
  const correct = picked.filter((p, i) => p === questions[i].answer).length;

  const pick = (qi: number, oi: number) =>
    setPicked((prev) => (prev[qi] !== null ? prev : prev.map((p, i) => (i === qi ? oi : p))));

  return (
    <>
      <ol className="quiz">
        {questions.map((q, qi) => {
          const choice = picked[qi];
          const done = choice !== null;
          const right = choice === q.answer;
          return (
            <li key={qi} className="question">
              <fieldset>
                <legend>
                  {qi + 1}. {q.q}
                </legend>
                {q.options.map((opt, oi) => {
                  let state = "";
                  if (done && oi === q.answer) state = " right";
                  else if (done && oi === choice) state = " wrong";
                  return (
                    <label key={oi} className={`option${state}`}>
                      <input
                        type="radio"
                        name={`q${qi}`}
                        checked={choice === oi}
                        disabled={done && choice !== oi}
                        onChange={() => pick(qi, oi)}
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </fieldset>
              {done && (
                <p className={`verdict${right ? "" : " missed"}`} aria-live="polite">
                  <span className="margin-note">{right ? "thik!" : "hoyni."}</span>
                  {q.explain}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      <div className="score">
        <span aria-live="polite">
          {answered === 0
            ? `${questions.length} questions. Pick an answer to check it.`
            : `${correct} correct out of ${answered} answered (${questions.length} total)`}
        </span>
        {answered > 0 && (
          <button type="button" className="button quiet" onClick={() => setPicked(questions.map(() => null))}>
            Start over
          </button>
        )}
      </div>
    </>
  );
}
