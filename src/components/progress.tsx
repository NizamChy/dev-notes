"use client";

import { useSyncExternalStore } from "react";
import { t, type Lang } from "@/lib/i18n";

const key = (topic: string) => `dev-notes:read:${topic}`;
const EVENT = "dev-notes:progress";
const EMPTY: readonly string[] = Object.freeze([]);
const cache = new Map<string, { raw: string | null; value: readonly string[] }>();

function read(topic: string): readonly string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key(topic));
  } catch {
    return EMPTY;
  }
  const hit = cache.get(topic);
  if (hit && hit.raw === raw) return hit.value;

  let value: readonly string[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) value = parsed.filter((x): x is string => typeof x === "string");
  } catch {
    value = EMPTY;
  }
  cache.set(topic, { raw, value });
  return value;
}

function write(topic: string, slugs: readonly string[]) {
  try {
    window.localStorage.setItem(key(topic), JSON.stringify(slugs));
  } catch {
    /* storage blocked: progress just won't persist */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useReadSections(topic: string): readonly string[] {
  return useSyncExternalStore(
    subscribe,
    () => read(topic),
    () => EMPTY,
  );
}

export function setRead(topic: string, slug: string, done: boolean) {
  const current = read(topic).filter((s) => s !== slug);
  write(topic, done ? [...current, slug] : current);
}

/** A red-pen tick, drawn as one stroke. */
export function Tick({ fresh = false }: { fresh?: boolean }) {
  return (
    <svg className={`tick${fresh ? " fresh" : ""}`} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M5 17.5c2.6 1.4 4.8 3.6 6.6 7.2C15.4 15.6 20.8 8.9 28 4.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Margin tick next to a section in the topic list. */
export function SectionTick({ topic, slug, lang }: { topic: string; slug: string; lang: Lang }) {
  const read = useReadSections(topic);
  if (!read.includes(slug)) return null;
  return (
    <span className="tick-slot">
      <Tick />
      <span className="visually-hidden">{t(lang).readLabel}</span>
    </span>
  );
}

/** Handwritten "5/16" in the margin of the home page. */
export function TopicProgress({ topic, slugs, lang }: { topic: string; slugs: string[]; lang: Lang }) {
  const read = useReadSections(topic);
  const done = slugs.filter((s) => read.includes(s)).length;
  if (done === 0) return null;
  return (
    <span className="progress-hand margin-note" aria-label={t(lang).progressLabel(done, slugs.length)}>
      {done === slugs.length ? t(lang).progressDone : `${done}/${slugs.length}`}
    </span>
  );
}

/** Tick in the margin beside the section title, plus the button that toggles it. */
export function MarkRead({ topic, slug, lang }: { topic: string; slug: string; lang: Lang }) {
  const read = useReadSections(topic);
  const done = read.includes(slug);
  return (
    <button
      type="button"
      className="button"
      aria-pressed={done}
      onClick={() => setRead(topic, slug, !done)}
    >
      {done ? t(lang).readUndo : t(lang).markRead}
    </button>
  );
}

export function HeadTick({ topic, slug }: { topic: string; slug: string }) {
  const read = useReadSections(topic);
  if (!read.includes(slug)) return null;
  return (
    <span className="tick-slot">
      <Tick fresh />
    </span>
  );
}
