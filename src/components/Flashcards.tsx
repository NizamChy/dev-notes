"use client";

import { useCallback, useEffect, useState } from "react";
import type { Flashcard } from "@/lib/content";
import { t, type Lang } from "@/lib/i18n";

export function Flashcards({ cards, lang }: { cards: Flashcard[]; lang: Lang }) {
  const d = t(lang);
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
          aria-label={flipped ? `${d.answer}: ${card.a}` : `${d.question}: ${card.q}`}
          onClick={() => setFlipped((f) => !f)}
        >
          <span className="face front" aria-hidden={flipped}>
            <span className="margin-note">{d.question}</span>
            <span className="q">{card.q}</span>
            <span className="hint">{d.flipHint}</span>
          </span>
          <span className="face back" aria-hidden={!flipped}>
            <span className="margin-note">{d.answer}</span>
            <span>{card.a}</span>
          </span>
        </button>
      </div>

      <div className="deck-nav">
        <span className="pos">
          {d.cardPos(pos + 1, cards.length)}
        </span>
        <button type="button" className="button quiet" onClick={shuffle}>
          {d.shuffle}
        </button>
        <button type="button" className="button quiet" onClick={() => go(-1)}>
          {d.prev}
        </button>
        <button type="button" className="button" onClick={() => go(1)}>
          {d.nextCard}
        </button>
      </div>
    </div>
  );
}
