"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { signOut } from "@/app/account/actions";
import { THEME_COOKIE, type Theme } from "@/i18n/config";
import type { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { useI18n } from "@/i18n/client";
import { cityName } from "@/i18n/names";
import { isBoolean, isString, useStored } from "../explore/useStored";
import { MOTION_COOKIE, MOTION_EVENT } from "../motion/lessMotion";
import { switchTheme, THEME_EVENT } from "../motion/switchTheme";
import { LanguagePicker } from "../site/Preferences";

const FALSE = false;
const CITIES = Object.keys(CITY_INFO) as City[];
const YEAR = 60 * 60 * 24 * 365;

function setCookie(name: string, value: string, maxAge = YEAR) {
  document.cookie = `${name}=${value}; path=/; max-age=${maxAge}; samesite=lax`;
}

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-4 last:border-0">
      <div className="min-w-0 flex-1 basis-52">
        <p className="font-bold leading-snug text-ink">{title}</p>
        {hint ? <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{hint}</p> : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-xl border border-line bg-paper p-1">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={`press rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
            value === o.v ? "bg-ink text-paper" : "text-ink-soft hover:text-ink"
          }`}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

const readMode = (): "light" | "dark" | "device" => {
  const t = document.documentElement.dataset.theme;
  return t === "light" || t === "dark" ? t : "device";
};
const subscribeTheme = (cb: () => void) => {
  window.addEventListener(THEME_EVENT, cb);
  return () => window.removeEventListener(THEME_EVENT, cb);
};
const readMotion = () => document.documentElement.dataset.motion === "reduce";
const subscribeMotion = (cb: () => void) => {
  window.addEventListener(MOTION_EVENT, cb);
  return () => window.removeEventListener(MOTION_EVENT, cb);
};

function Card({ title, emoji, children }: { title: string; emoji: string; children: ReactNode }) {
  return (
    <section className="rounded-[20px] border border-line bg-card px-5 sm:px-6">
      <h2 className="flex items-center gap-2 border-b border-line py-4 font-display text-lg font-extrabold text-ink sm:text-xl">
        <span aria-hidden>{emoji}</span>
        <span>{title}</span>
      </h2>
      {children}
    </section>
  );
}

export function Settings({ theme, user, features }: {
  theme: Theme | null;
  user: { name: string; provider: "google" | null } | null;
  features: { accounts: boolean; google: boolean; ai: string | null; demo: boolean };
}) {
  const mode = useSyncExternalStore(subscribeTheme, readMode, () => theme ?? "device");
  const reduced = useSyncExternalStore(subscribeMotion, readMotion, () => false);
  const [home, setHome] = useStored<string>("sj_home_city", "", isString);
  const [collapsed, setCollapsed] = useStored("sj_nav_collapsed", FALSE, isBoolean);
  const [cleared, setCleared] = useState(false);
  const { t } = useI18n();
  const S = t.settings;

  function setTheme(v: "light" | "dark" | "device") {
    if (v === "device") setCookie(THEME_COOKIE, "", 0);
    else setCookie(THEME_COOKIE, v);
    // Also recolours the live background and the phone's browser bar.
    switchTheme(v === "device" ? null : v, document.activeElement);
  }

  function setReduced(on: boolean) {
    if (on) document.documentElement.dataset.motion = "reduce";
    else delete document.documentElement.dataset.motion;
    setCookie(MOTION_COOKIE, on ? "reduce" : "", on ? YEAR : 0);
    window.dispatchEvent(new Event(MOTION_EVENT));
  }

  function exportData() {
    const data: Record<string, unknown> = { exportedAt: new Date().toISOString(), app: "SmartJourney AI" };
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith("sj_")) continue;
      try {
        data[k] = JSON.parse(localStorage.getItem(k) ?? "null");
      } catch {
        data[k] = localStorage.getItem(k);
      }
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "smartjourney-my-data.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearDevice() {
    if (!window.confirm(S.confirmClear)) return;
    Object.keys(localStorage).filter((k) => k.startsWith("sj_")).forEach((k) => localStorage.removeItem(k));
    setCleared(true);
    window.location.reload();
  }

  const status = (on: boolean, yes: string, no: string) => (
    <span className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold ${on ? "bg-leaf-soft text-leaf" : "bg-paper text-ink-soft"}`}>
      <span aria-hidden className={`h-2 w-2 rounded-full ${on ? "bg-leaf" : "bg-ink-soft/50"}`} />
      <span>{on ? yes : no}</span>
    </span>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{S.kicker}</p>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{S.title}</h1>
        <p className="text-sm text-ink-soft sm:text-base">{S.lede}</p>
      </header>

      <Card title={S.appearance} emoji="🎨">
        <Row title={S.language} hint={S.languageHint}>
          <LanguagePicker />
        </Row>
        <Row title={S.theme} hint={S.themeHint}>
          <Segmented label={S.theme} value={mode} onChange={setTheme} options={[{ v: "light", l: S.day }, { v: "dark", l: S.night }, { v: "device", l: S.device }]} />
        </Row>
        <Row title={S.reduce} hint={S.reduceHint}>
          <button
            type="button"
            role="switch"
            aria-checked={reduced}
            aria-label={S.reduce}
            onClick={() => setReduced(!reduced)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition motion-reduce:transition-none ${reduced ? "bg-metro" : "bg-line"}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all motion-reduce:transition-none ${reduced ? "left-6" : "left-1"}`} />
          </button>
        </Row>
        <Row title={S.compact} hint={S.compactHint}>
          <button
            type="button"
            role="switch"
            aria-checked={collapsed}
            aria-label={S.compact}
            onClick={() => setCollapsed(!collapsed)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition motion-reduce:transition-none ${collapsed ? "bg-metro" : "bg-line"}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all motion-reduce:transition-none ${collapsed ? "left-6" : "left-1"}`} />
          </button>
        </Row>
      </Card>

      <Card title={S.travel} emoji="🧭">
        <Row title={S.homeCity} hint={S.homeCityHint}>
          <select
            aria-label={S.homeCity}
            value={home}
            onChange={(e) => setHome(e.target.value)}
            className="max-w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-metro"
          >
            <option value="">{S.notSet}</option>
            {CITIES.map((c) => <option key={c} value={c}>{cityName(t, c, CITY_INFO[c].label)}</option>)}
          </select>
        </Row>
      </Card>

      <Card title={S.account} emoji="👤">
        {user ? (
          <Row title={user.name} hint={user.provider === "google" ? S.googleSynced : S.usernameSynced}>
            <Link href="/account" className="press rounded-xl border border-line bg-paper px-4 py-2 text-sm font-bold text-ink hover:border-metro">{S.details}</Link>
            <form action={signOut}><button type="submit" className="press rounded-xl border border-signal/40 px-4 py-2 text-sm font-bold text-signal hover:bg-signal-soft">{S.signOut}</button></form>
          </Row>
        ) : (
          <Row title={S.guest} hint={S.guestHint}>
            <Link href="/login" className="press rounded-xl border border-line bg-paper px-4 py-2 text-sm font-bold text-ink hover:border-metro">{S.logIn}</Link>
            <Link href="/signup" className="press rounded-xl bg-metro px-4 py-2 text-sm font-bold text-white">{S.signUp}</Link>
          </Row>
        )}
      </Card>

      <Card title={S.data} emoji="🗂️">
        <Row title={S.download} hint={S.downloadHint}>
          <button type="button" onClick={exportData} className="press rounded-xl border border-line bg-paper px-4 py-2 text-sm font-bold text-ink hover:border-metro">{S.export}</button>
        </Row>
        <Row title={S.clearDevice} hint={S.clearHint}>
          <button type="button" onClick={clearDevice} className="press rounded-xl border border-signal/40 px-4 py-2 text-sm font-bold text-signal hover:bg-signal-soft">{cleared ? S.cleared : S.clear}</button>
        </Row>
      </Card>

      <Card title={S.deployment} emoji="🛰️">
        <Row title={S.accounts} hint={S.accountsHint}>{status(features.accounts, S.on, S.off)}</Row>
        <Row title={S.google} hint={S.googleHint}>{status(features.google, S.on, S.notSetUp)}</Row>
        <Row title={S.ai} hint={S.aiHint}>{status(Boolean(features.ai), S.liveAi(features.ai ?? ""), S.ruleBased)}</Row>
        {features.demo ? <Row title={S.demo} hint={S.demoHint}>{status(true, S.on, S.off)}</Row> : null}
      </Card>

      <p className="text-center text-sm text-ink-soft">{S.madeBy} <strong className="text-gradient">Team SuperNova</strong></p>
    </div>
  );
}
