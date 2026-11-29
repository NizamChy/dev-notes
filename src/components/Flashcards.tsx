"use client";

import { useCallback, useEffect, useState } from "react";
import type { Flashcard } from "@/lib/content";

export function Flashcards({ cards }: { cards: Flashcard[] }) {
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const card = cards[order[pos]];

  const go = useCallback(
    (delta: number) => {
      setFlipped(false);
      setPos((p) => (p + delta + cards.length) % cards.length);
    },
    [cards.length],
  );

  const shuffle = () => {
    const next = [...order];
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setOrder(next);
    setPos(0);
    setFlipped(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea")) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  if (!card) return null;

  return (
    <div className="deck">
      <div className="card-stage">
        <button
          type="button"
          className="flashcard"
          aria-pressed={flipped}
          aria-label={flipped ? `Answer: ${card.a}` : `Question: ${card.q}. Press to see the answer.`}
          onClick={() => setFlipped((f) => !f)}
        >
          <span className="face front" aria-hidden={flipped}>
            <span className="margin-note">prosno</span>
            <span className="q">{card.q}</span>
            <span className="hint">Click or press Enter to flip. Arrow keys move between cards.</span>
          </span>
          <span className="face back" aria-hidden={!flipped}>
            <span className="margin-note">uttor</span>
            <span>{card.a}</span>
          </span>
        </button>
      </div>

      <div className="deck-nav">
        <span className="pos">
          Card {pos + 1} of {cards.length}
        </span>
        <button type="button" className="button quiet" onClick={shuffle}>
          Shuffle
        </button>
        <button type="button" className="button quiet" onClick={() => go(-1)}>
          Previous
        </button>
        <button type="button" className="button" onClick={() => go(1)}>
          Next card
        </button>
      </div>
    </div>
  );
}
