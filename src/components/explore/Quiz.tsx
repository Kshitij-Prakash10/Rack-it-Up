"use client";

import { useRef, useState } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { confetti } from "../motion/confetti";
import { isNumber, useStored } from "./useStored";
import { REGION_EMOJI, regionColor, regionInk } from "./regionStyle";
import { useI18n } from "@/i18n/client";
import type { Messages } from "@/i18n/messages";
import { stateName } from "@/i18n/names";
import { atlasEn } from "@/i18n/atlas/display";

const ROUNDS = 8;
const POINTS = [3, 2, 1] as const;

interface Clue {
  icon: string;
  kind: "plate" | "celebrate" | "famous";
  label: string;
  text: string;
  /** Set when the clue is a generated hint rather than atlas data, so it can be shown in the UI language. */
  hint?: { capital: string } | { bestTime: string };
}
interface Question {
  answer: AtlasState;
  options: AtlasState[];
  clues: Clue[];
}

/**
 * A clue must not give the answer away (e.g. "Goan fish curry" for Goa, "Kashmiri…" for J&K).
 * Checked on the English text; the clue shown is the same item in the UI language.
 */
function safe(state: AtlasState, key: "foods" | "festivals" | "famousFor"): string | null {
  const en = atlasEn(state);
  const stems = [...state.name.split(/[^A-Za-z]+/), en.capital]
    .filter((w) => w.length >= 3 && !["and", "Pradesh", "Islands"].includes(w))
    .map((w) => w.slice(0, 4).toLowerCase());
  const i = en[key].findIndex((x) => !stems.some((st) => x.toLowerCase().includes(st)));
  return i < 0 ? null : (state[key][i] ?? en[key][i]);
}

export function cluesFor(state: AtlasState): Clue[] {
  const food = safe(state, "foods");
  const fest = safe(state, "festivals");
  const fame = safe(state, "famousFor");
  return [
    { icon: "🍛", kind: "plate", label: "On the plate", text: food ?? `Its capital starts with “${state.capital[0]}”`, hint: food ? undefined : { capital: state.capital[0] } },
    { icon: "🎉", kind: "celebrate", label: "They celebrate", text: fest ?? `Best time to visit: ${state.bestTime}`, hint: fest ? undefined : { bestTime: state.bestTime } },
    { icon: "📍", kind: "famous", label: "Famous for", text: fame ?? `Its capital starts with “${state.capital[0]}”`, hint: fame ? undefined : { capital: state.capital[0] } },
  ];
}

function clueText(c: Clue, Q: Messages["explore"]["quiz"]): string {
  if (!c.hint) return c.text;
  return "capital" in c.hint ? Q.capitalStarts(c.hint.capital) : Q.bestTime(c.hint.bestTime);
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeRound(states: AtlasState[]): Question[] {
  return shuffle(states)
    .slice(0, ROUNDS)
    .map((answer) => {
      // Two decoys from the same region make it fair-but-tricky; the rest from anywhere.
      const near = shuffle(states.filter((s) => s.id !== answer.id && s.region === answer.region)).slice(0, 2);
      const far = shuffle(states.filter((s) => s.id !== answer.id && !near.includes(s))).slice(0, 3 - near.length);
      return { answer, options: shuffle([answer, ...near, ...far]), clues: cluesFor(answer) };
    });
}

export function Quiz({ states, onOpenState }: { states: AtlasState[]; onOpenState: (id: string) => void }) {
  const [best, setBest] = useStored<number>("sj_quiz_best", 0, isNumber);
  const [qs, setQs] = useState<Question[] | null>(null);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(1);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [shake, setShake] = useState(0);
  const [prevBest, setPrevBest] = useState(0);
  const host = useRef<HTMLDivElement>(null);
  const { t } = useI18n();
  const Q = t.explore.quiz;

  function start() {
    setQs(makeRound(states));
    setPrevBest(best);
    setI(0);
    setShown(1);
    setPicked(null);
    setScore(0);
    setStreak(0);
  }

  if (!qs) {
    return (
      <div className="grid items-center gap-6 rounded-[28px] border-2 border-ink bg-card p-6 shadow-[6px_6px_0_0_var(--color-metro)] sm:p-10 md:grid-cols-[1fr_auto]">
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{Q.kicker}</p>
          <h3 className="font-display text-3xl font-extrabold leading-tight">{Q.title}</h3>
          <p className="max-w-prose text-ink-soft">
            {Q.intro(ROUNDS)}
          </p>
          {best > 0 ? <p className="text-sm font-bold">{Q.best(best, ROUNDS * 3)}</p> : null}
        </div>
        <button type="button" onClick={start} className="press rounded-full border-2 border-ink bg-metro px-8 py-4 font-display text-xl font-extrabold text-white shadow-[4px_4px_0_0_var(--color-ink)]">
          {Q.start}
        </button>
      </div>
    );
  }

  if (i >= qs.length) {
    const max = ROUNDS * 3;
    const verdict = score >= max * 0.75 ? Q.legend : score >= max * 0.45 ? Q.seasoned : Q.trip;
    return (
      <div ref={host} className="sj-pop relative space-y-4 rounded-[28px] border-2 border-ink bg-card p-8 text-center shadow-[6px_6px_0_0_var(--color-auto)]">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">{Q.final}</p>
        <p className="font-display text-6xl font-extrabold">
          {score}
          <span className="text-2xl text-ink-soft"> / {max}</span>
        </p>
        <p className="text-xl font-bold">{verdict}</p>
        {score > prevBest ? <p className="text-sm font-semibold text-leaf">{Q.newBest}</p> : <p className="text-sm text-ink-soft">{Q.bestSoFar(best)}</p>}
        <button type="button" onClick={start} className="press rounded-full bg-ink px-6 py-3 font-bold text-paper">
          {Q.again}
        </button>
      </div>
    );
  }

  const q = qs[i];
  const done = picked !== null;
  const correct = picked === q.answer.id;

  function pick(id: string) {
    if (done) return;
    setPicked(id);
    if (id === q.answer.id) {
      const pts = POINTS[shown - 1];
      setScore((s) => s + pts);
      setStreak((s) => s + 1);
      confetti(host.current, 22);
    } else {
      setStreak(0);
      setShake((n) => n + 1);
    }
  }

  function next() {
    const last = i + 1 >= qs!.length;
    if (last) setBest((b) => Math.max(b, score));
    setI(i + 1);
    setShown(1);
    setPicked(null);
  }

  return (
    <div ref={host} className="relative grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
          <span>
            {Q.round(i + 1, qs.length)}
          </span>
          <span className="flex gap-2">
            <span className="rounded-full bg-auto px-3 py-1 text-on-auto">⭐ {score}</span>
            <span className="rounded-full bg-signal-soft px-3 py-1">🔥 {streak}</span>
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-metro transition-[width] duration-500" style={{ width: `${(i / qs.length) * 100}%` }} />
        </div>

        <ol className="space-y-2" aria-live="polite">
          {q.clues.slice(0, done ? 3 : shown).map((c, n) => (
            <li key={`${i}-${n}`} className="sj-rise flex items-start gap-3 rounded-2xl border border-line bg-card p-4">
              <span aria-hidden className="text-2xl">{c.icon}</span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">
                  {Q.clue(n + 1, Q[c.kind])}
                </p>
                <p className="text-lg font-bold">{clueText(c, Q)}</p>
              </div>
            </li>
          ))}
        </ol>
        {!done && shown < 3 ? (
          <button type="button" onClick={() => setShown(shown + 1)} className="press rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold">
            {Q.another(POINTS[shown])}
          </button>
        ) : null}
      </div>

      <div key={shake} className={`space-y-2 ${shake && done && !correct ? "sj-shake" : ""}`}>
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">{Q.which}</p>
        {q.options.map((o) => {
          const isAns = o.id === q.answer.id;
          const state = !done ? "idle" : isAns ? "right" : o.id === picked ? "wrong" : "dim";
          return (
            <button
              key={o.id}
              type="button"
              disabled={done}
              onClick={() => pick(o.id)}
              className={`press flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-left font-bold transition ${
                state === "right" ? "border-leaf bg-leaf-soft" : state === "wrong" ? "border-signal bg-signal-soft" : state === "dim" ? "border-line opacity-50" : "border-ink bg-card hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_var(--color-ink)]"
              }`}
            >
              <span>{stateName(t, o)}</span>
              <span aria-hidden>{state === "right" ? "✅" : state === "wrong" ? "❌" : REGION_EMOJI[o.region]}</span>
            </button>
          );
        })}
        {done ? (
          <div className="sj-pop space-y-3 rounded-2xl p-4" style={{ background: regionColor(q.answer.region), color: regionInk(q.answer.region) }}>
            <p className="font-display text-xl font-extrabold">{correct ? Q.yes(POINTS[shown - 1]) : Q.was(stateName(t, q.answer))}</p>
            <p className="text-sm font-semibold opacity-90">{q.answer.funFact}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={next} className="press rounded-full bg-white px-4 py-2 text-sm font-bold text-[#1e1537]">
                {i + 1 >= qs.length ? Q.seeScore : Q.next}
              </button>
              <button type="button" onClick={() => onOpenState(q.answer.id)} className="press rounded-full bg-black/15 px-4 py-2 text-sm font-bold">
                {Q.explore(q.answer.code)}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
