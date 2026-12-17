"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type PointerEvent } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { flattenCities, REGION_LABEL, type CityRef } from "@/features/explore/shared";
import { CITY_INFO } from "@/lib/seed/cities";
import { destinationLinks } from "@/features/explore/destinations";
import { confetti } from "../motion/confetti";
import { REGION_EMOJI, regionColor, regionInk } from "./regionStyle";
import { useI18n } from "@/i18n/client";
import { cityLabel } from "@/i18n/atlas/display";
import { cityName } from "@/i18n/names";

const THRESHOLD = 110;

/** Stable interleave across states so the first cards already span India (no random on the server). */
function interleave(cities: CityRef[]): CityRef[] {
  const byState = new Map<string, CityRef[]>();
  for (const c of cities) byState.set(c.stateId, [...(byState.get(c.stateId) ?? []), c]);
  const queues = [...byState.values()];
  const out: CityRef[] = [];
  for (let round = 0; out.length < cities.length; round++) {
    for (const q of queues) if (q[round]) out.push(q[round]);
  }
  return out;
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function SwipeDeck({ states, saved, onSave, onOpenState }: {
  states: AtlasState[];
  saved: (id: string) => boolean;
  onSave: (id: string) => void;
  onOpenState: (stateId: string) => void;
}) {
  const byId = useMemo(() => new Map(states.map((s) => [s.id, s])), [states]);
  const { t } = useI18n();
  const W = t.explore.swipe;
  const sName = (c: CityRef) => t.names.states[c.stateId] ?? c.stateName;
  const live = (c: string) => cityName(t, c, CITY_INFO[c as keyof typeof CITY_INFO].label);
  const [deck, setDeck] = useState<CityRef[]>(() => interleave(flattenCities(states)));
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState<{ dx: number; dy: number; active: boolean }>({ dx: 0, dy: 0, active: false });
  const [leaving, setLeaving] = useState<null | "left" | "right">(null);
  const [liked, setLiked] = useState(0);
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const card = deck[index];
  const planHref = card ? destinationLinks(card.id, card, t.planQuery).planHref : null;
  const done = index >= deck.length;

  function decide(dir: "left" | "right") {
    if (!card || leaving) return;
    setLeaving(dir);
    if (dir === "right") {
      if (!saved(card.id)) onSave(card.id);
      setLiked((n) => n + 1);
      confetti(stage.current, 18);
    }
    window.setTimeout(() => {
      setIndex((i) => i + 1);
      setLeaving(null);
      setDrag({ dx: 0, dy: 0, active: false });
    }, 260);
  }

  function onDown(e: PointerEvent<HTMLDivElement>) {
    if (leaving || (e.target as HTMLElement).closest("a,button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    setDrag({ dx: 0, dy: 0, active: true });
  }
  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    setDrag({ dx: e.clientX - start.current.x, dy: (e.clientY - start.current.y) * 0.4, active: true });
  }
  function onUp(e: PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    const velocity = dx / Math.max(1, performance.now() - start.current.t); // px per ms
    start.current = null;
    if (dx > THRESHOLD || velocity > 0.7) decide("right");
    else if (dx < -THRESHOLD || velocity < -0.7) decide("left");
    else setDrag({ dx: 0, dy: 0, active: false });
  }

  const flyX = leaving === "right" ? 600 : leaving === "left" ? -600 : drag.dx;
  const rot = flyX / 18;
  const likeOpacity = Math.min(1, Math.max(0, flyX / THRESHOLD));
  const nopeOpacity = Math.min(1, Math.max(0, -flyX / THRESHOLD));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <div>
        <div ref={stage} className="relative mx-auto h-[440px] w-full max-w-[380px]" aria-live="polite">
          {done ? (
            <div className="sj-rise grid h-full place-items-center rounded-[28px] border-2 border-dashed border-line bg-card p-6 text-center">
              <div>
                <p className="text-5xl" aria-hidden>🎒</p>
                <p className="mt-3 font-display text-2xl font-extrabold">{W.seenAll(deck.length)}</p>
                <p className="mt-1 text-sm text-ink-soft">{W.savedRound(liked)}</p>
                <button type="button" onClick={() => { setDeck(shuffle(deck)); setIndex(0); setLiked(0); }} className="press mt-4 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-paper">
                  {W.again}
                </button>
              </div>
            </div>
          ) : (
            deck.slice(index, index + 3).map((c, depth) => {
              const s = byId.get(c.stateId);
              const top = depth === 0;
              const style: React.CSSProperties = top
                ? {
                    transform: `translate(${flyX}px, ${drag.dy}px) rotate(${rot}deg)`,
                    transition: drag.active && !leaving ? "none" : "transform 0.32s cubic-bezier(0.2,0.8,0.2,1), opacity 0.32s",
                    opacity: leaving ? 0 : 1,
                    zIndex: 3,
                  }
                : { transform: `translateY(${depth * 14}px) scale(${1 - depth * 0.05})`, zIndex: 3 - depth, transition: "transform 0.3s" };
              return (
                <div
                  key={c.id}
                  className={`absolute inset-0 select-none overflow-hidden rounded-[28px] border-2 border-ink bg-card shadow-[6px_6px_0_0_var(--color-ink)] ${top ? "drag-surface cursor-grab active:cursor-grabbing" : "pointer-events-none"}`}
                  style={style}
                  onPointerDown={top ? onDown : undefined}
                  onPointerMove={top ? onMove : undefined}
                  onPointerUp={top ? onUp : undefined}
                  onPointerCancel={top ? onUp : undefined}
                  aria-hidden={!top}
                >
                  <div className="relative h-[52%] overflow-hidden" style={{ background: regionColor(c.region), color: regionInk(c.region) }}>
                    <div aria-hidden className="absolute -bottom-6 -right-4 font-display text-[8rem] font-extrabold leading-none opacity-20">{c.stateCode}</div>
                    <div aria-hidden className="sj-float absolute left-5 top-5 text-6xl">{REGION_EMOJI[c.region]}</div>
                    <div className="absolute bottom-4 left-5 right-5">
                      <p className="text-xs font-bold uppercase tracking-[0.14em] opacity-85">{sName(c)} · {t.names.regions[c.region] ?? REGION_LABEL[c.region]}</p>
                      <p className="font-display text-4xl font-extrabold leading-none">{cityLabel(c)}</p>
                    </div>
                    {top ? (
                      <>
                        <span className="absolute right-4 top-5 rotate-12 rounded-xl border-4 border-[#0aac23] bg-white/90 px-3 py-1 font-display text-xl font-extrabold text-[#0a7a1a]" style={{ opacity: likeOpacity }}>
                          {W.wanna}
                        </span>
                        <span className="absolute left-4 top-24 -rotate-12 rounded-xl border-4 border-[#dc3c3d] bg-white/90 px-3 py-1 font-display text-xl font-extrabold text-[#b81f33]" style={{ opacity: nopeOpacity }}>
                          {W.skip}
                        </span>
                      </>
                    ) : null}
                  </div>
                  <div className="space-y-2.5 p-5">
                    <p className="text-[15px] font-semibold leading-snug">{c.blurb}</p>
                    {s ? (
                      <p className="text-sm text-ink-soft">
                        <span aria-hidden>🍽️</span> {W.tryFood} {s.foods[0]} · <span aria-hidden>🎉</span> {s.festivals[0]}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {c.live ? (
                        <span className="rounded-full bg-leaf-soft px-2.5 py-1 text-xs font-bold text-leaf">{W.pricedIn(live(c.live))}</span>
                      ) : (
                        <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-semibold text-ink-soft">{W.inspiration}</span>
                      )}
                      {saved(c.id) ? <span className="rounded-full bg-[#e0569b] px-2.5 py-1 text-xs font-bold text-white">{W.saved}</span> : null}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {!done ? (
          <div className="mt-5 flex items-center justify-center gap-4" role="group" aria-label={W.decide}>
            <button type="button" onClick={() => decide("left")} aria-label={W.skipAria(card ? cityLabel(card) : "")} className="press grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-card text-2xl text-[#b81f33] shadow-[3px_3px_0_0_var(--color-ink)]">
              ✕
            </button>
            <button type="button" onClick={() => card && onOpenState(card.stateId)} aria-label={W.openAria(card ? sName(card) : "")} className="press grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-card text-lg shadow-[3px_3px_0_0_var(--color-ink)]">
              ℹ️
            </button>
            <button type="button" onClick={() => decide("right")} aria-label={W.saveAria(card ? cityLabel(card) : "")} className="press grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-[#e0569b] text-2xl text-white shadow-[3px_3px_0_0_var(--color-ink)]">
              ♥
            </button>
          </div>
        ) : null}
        <p className="mt-3 text-center text-xs text-ink-soft">
          {W.help(Math.min(index + 1, deck.length), deck.length)}
        </p>
      </div>

      <div className="space-y-4">
        <h3 className="font-display text-2xl font-extrabold">{W.title}</h3>
        <p className="max-w-prose text-ink-soft">
          {W.body} <strong className="text-leaf">{W.bodyPriced}</strong> {W.bodyEnd}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { setDeck(shuffle(deck)); setIndex(0); }} className="press rounded-full border-2 border-ink bg-auto px-4 py-2 text-sm font-bold text-on-auto shadow-[3px_3px_0_0_var(--color-ink)]">
            {W.shuffle}
          </button>
          {card && planHref ? (
            <Link href={planHref} className="press rounded-full border-2 border-ink bg-card px-4 py-2 text-sm font-bold shadow-[3px_3px_0_0_var(--color-ink)]">
              {W.planCity(cityLabel(card))}
            </Link>
          ) : null}
        </div>
        <p className="rounded-2xl bg-paper p-3 text-xs text-ink-soft">
          {W.keyboard}
        </p>
      </div>
    </div>
  );
}
