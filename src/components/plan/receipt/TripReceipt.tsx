"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Itinerary } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { ReceiptIcon, ShareIcon } from "../../icons";
import { Button, EstBadge } from "../../ui";
import { formatCo2, formatInr, formatMinutes } from "../../format";
import { useLandmarks } from "../../landmarks";
import { RECEIPT_COPY } from "./copy";
import { buildReceipt, fareText, formatReceiptText, statusText, timeText } from "./receiptText";

const ROOT_ID = "sj-trip-receipt";

/**
 * Print rules, active only while the receipt is open: hide the rest of the page,
 * lay the receipt out as plain black-on-white A4, and drop the buttons.
 */
const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 14mm; }
  html, body { background: #fff !important; }
  body > *:not(#${ROOT_ID}) { display: none !important; }
  #${ROOT_ID} dialog {
    position: static !important; inset: auto !important; transform: none !important;
    width: auto !important; max-width: none !important; max-height: none !important; height: auto !important;
    overflow: visible !important; margin: 0 !important; padding: 0 !important;
    border: 0 !important; border-radius: 0 !important; box-shadow: none !important;
  }
  #${ROOT_ID} dialog::backdrop { display: none !important; background: none !important; }
  #${ROOT_ID} [data-receipt-screen-only] { display: none !important; }
  #${ROOT_ID} [data-receipt-body] { padding: 0 !important; overflow: visible !important; max-height: none !important; }
  #${ROOT_ID} * { color: #000 !important; background: transparent !important; border-color: #999 !important; box-shadow: none !important; }
  #${ROOT_ID} section, #${ROOT_ID} li { break-inside: avoid; }
  #${ROOT_ID} a { text-decoration: none !important; }
}
`;

type Status = { tone: "ok" | "error"; text: string } | null;

async function copyText(text: string, container: HTMLElement | null): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path (e.g. clipboard permission denied)
  }
  if (!container) return false;
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  container.appendChild(ta);
  try {
    ta.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    ta.remove();
  }
}

/** "Trip receipt" button for the totals card; opens a printable, copyable, shareable receipt. */
export function TripReceipt({ itinerary, budget, partySize }: { itinerary: Itinerary; budget: number | null; partySize: number }) {
  const { locale } = useI18n();
  const rc = RECEIPT_COPY[locale];
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Button
        ref={trigger}
        variant="secondary"
        size="sm"
        className="mt-3 w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-metro"
        aria-haspopup="dialog"
        title={rc.openAria}
        onClick={() => setOpen(true)}
      >
        <ReceiptIcon size={15} className="text-metro" />
        {rc.open}
      </Button>
      {open
        ? createPortal(
            <ReceiptDialog
              itinerary={itinerary}
              budget={budget}
              partySize={partySize}
              onClose={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
            />,
            document.body,
          )
        : null}
    </>
  );
}

function ReceiptDialog({ itinerary, budget, partySize, onClose }: {
  itinerary: Itinerary;
  budget: number | null;
  partySize: number;
  onClose: () => void;
}) {
  const { t, locale } = useI18n();
  const rc = RECEIPT_COPY[locale];
  const { nameOf } = useLandmarks();
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [status, setStatus] = useState<Status>(null);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const model = useMemo(() => buildReceipt(itinerary, { partySize, budgetInr: budget, nameOf }), [itinerary, partySize, budget, nameOf]);
  const text = useMemo(() => formatReceiptText(model, t, rc), [model, t, rc]);

  useEffect(() => {
    const d = dialog.current;
    // Removing the element on unmount closes it, so no cleanup (which would also re-fire onClose in dev).
    if (d && !d.open) d.showModal();
  }, []);

  const copy = async () => {
    const ok = await copyText(text, dialog.current);
    setStatus(ok ? { tone: "ok", text: rc.copied } : { tone: "error", text: rc.copyFailed });
  };

  const share = async () => {
    try {
      await navigator.share({ title: `SmartJourney AI · ${rc.heading}`, text });
      setStatus({ tone: "ok", text: rc.shared });
    } catch (e) {
      // The user closed the share sheet: say nothing. Anything else: fall back to copying.
      if (e instanceof DOMException && e.name === "AbortError") return;
      await copy();
    }
  };

  const f = t.footer;
  const stampLabel = statusText(model.status, t);
  const stampTone = model.status.kind === "over" ? "border-signal text-signal bg-signal-soft/70" : "border-leaf text-leaf bg-leaf-soft/70";
  return (
    <div id={ROOT_ID}>
      <style>{PRINT_CSS}</style>
      <dialog
        ref={dialog}
        aria-labelledby={headingId}
        onClose={onClose}
        className="m-auto max-h-[92dvh] w-[calc(100vw-1rem)] max-w-2xl overflow-hidden rounded-[26px] border-2 border-ink bg-card p-0 text-ink shadow-[8px_8px_0_0_var(--color-ink)] backdrop:bg-black/50"
      >
        <div data-receipt-body className="relative max-h-[92dvh] overflow-y-auto p-4 sm:p-6">
          {/* Perforated ticket stub notches matching AuthTabs */}
          <span aria-hidden data-receipt-screen-only className="pointer-events-none absolute -left-[11px] top-[102px] h-5 w-5 rounded-full border-2 border-ink bg-paper [clip-path:inset(0_0_0_50%)]" />
          <span aria-hidden data-receipt-screen-only className="pointer-events-none absolute -right-[11px] top-[102px] h-5 w-5 rounded-full border-2 border-ink bg-paper [clip-path:inset(0_50%_0_0)]" />

          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-metro">SmartJourney AI · Fare stub</p>
              <h2 id={headingId} className="text-2xl font-extrabold leading-tight">{rc.heading}</h2>
              <p className="mt-0.5 text-sm text-ink-soft">{t.plan.heading(model.days, model.cityName)}</p>
            </div>
            <div className="flex items-center gap-2">
              {model.status.kind !== "none" ? (
                <span className={`sj-stamp-in hidden rounded-lg border-2 px-2.5 py-1 font-display text-xs font-extrabold sm:inline-block ${stampTone}`}>
                  {stampLabel}
                </span>
              ) : null}
              <button
                type="button"
                data-receipt-screen-only
                onClick={() => dialog.current?.close()}
                aria-label={rc.close}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-xl text-ink-soft hover:bg-metro-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-metro"
              >
                <span aria-hidden>×</span>
              </button>
            </div>
          </div>

          <div aria-hidden data-receipt-screen-only className="my-4 border-t-2 border-dashed border-line" />

          <div data-receipt-screen-only className="flex flex-wrap gap-2">
            <Button size="sm" title={rc.printAria} onClick={() => window.print()} className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-metro">
              <ReceiptIcon size={14} />
              {rc.print}
            </Button>
            <Button size="sm" variant="secondary" title={rc.copyAria} onClick={() => void copy()} className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-metro">
              {rc.copy}
            </Button>
            {canShare ? (
              <Button size="sm" variant="secondary" title={rc.shareAria} onClick={() => void share()} className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-metro">
                <ShareIcon size={14} />
                {rc.share}
              </Button>
            ) : null}
          </div>
          <p data-receipt-screen-only role="status" aria-live="polite" className={`mt-2 min-h-5 text-sm ${status?.tone === "error" ? "text-signal" : "text-leaf"}`}>
            {status?.text ?? ""}
          </p>

          <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
            <div className="rounded-xl bg-paper px-3 py-2">
              <dt className="text-ink-soft">{rc.city}</dt>
              <dd className="font-semibold">{model.cityName}</dd>
            </div>
            <div className="rounded-xl bg-paper px-3 py-2">
              <dt className="text-ink-soft">{rc.days}</dt>
              <dd className="font-semibold">{model.days}</dd>
            </div>
            <div className="rounded-xl bg-paper px-3 py-2">
              <dt className="text-ink-soft">{rc.party}</dt>
              <dd className="font-semibold">{model.partySize}</dd>
            </div>
          </dl>

          {model.dayList.map((d) => (
            <section key={d.day} className="mt-4" aria-labelledby={`${headingId}-day-${d.day}`}>
              <h3 id={`${headingId}-day-${d.day}`} className="border-b border-line pb-1 text-lg font-extrabold">
                {t.plan.day(d.day)}
              </h3>
              <ol className="divide-y divide-line text-sm">
                {d.rows.map((r) => {
                  const fare = fareText({ ...r, estimated: false }, t);
                  return (
                    <li key={r.key} className="grid grid-cols-[4.5rem_1fr_auto] gap-x-3 py-1.5">
                      <span className="break-words tabular-nums text-ink-soft">{timeText(r, t)}</span>
                      <span className="min-w-0">
                        <span className="font-semibold">{r.title}</span>
                        {r.place ? <span className="block text-ink-soft">{r.place}</span> : null}
                        {r.mode ? (
                          <span className="block text-xs text-ink-soft">
                            {t.modes[r.mode]}
                            {r.minutes !== null ? ` · ${formatMinutes(r.minutes)}` : ""}
                            {r.co2g !== null ? ` · ${formatCo2(r.co2g)} CO2` : ""}
                          </span>
                        ) : null}
                      </span>
                      <span className="flex flex-col items-end gap-0.5 text-right">
                        {fare ? <span className="font-semibold tabular-nums">{fare}</span> : null}
                        {r.estimated ? <EstBadge /> : null}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}

          <section className="mt-5 rounded-xl border border-line p-3" aria-label={t.totals.title}>
            <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
              <dt>{t.totals.activities}</dt>
              <dd className="text-right tabular-nums">{formatInr(model.totals.activitiesInr)}</dd>
              <dt>{t.totals.transport}</dt>
              <dd className="text-right tabular-nums">{formatInr(model.totals.transportInr)}</dd>
              <dt className="text-base font-extrabold">{t.totals.title}</dt>
              <dd className="text-right text-base font-extrabold tabular-nums">{formatInr(model.totals.totalInr)}</dd>
              {model.perHeadInr !== null ? (
                <>
                  <dt>
                    {rc.perHead(model.partySize)} <span className="text-xs text-ink-soft">({rc.perHeadNote})</span>
                  </dt>
                  <dd className="text-right font-semibold tabular-nums">{formatInr(model.perHeadInr)}</dd>
                </>
              ) : null}
              <dt>{rc.budget}</dt>
              <dd className="text-right tabular-nums">{model.budgetInr !== null && model.budgetInr > 0 ? formatInr(model.budgetInr) : "—"}</dd>
              <dt>{rc.status}</dt>
              <dd className={`text-right font-semibold ${model.status.kind === "over" ? "text-signal" : "text-leaf"}`}>{statusText(model.status, t)}</dd>
              <dt>{rc.co2}</dt>
              <dd className="text-right">{t.totals.co2Vs(formatCo2(model.totals.co2g), formatCo2(model.totals.co2AllCabG))}</dd>
            </dl>
          </section>

          <div className="mt-3 space-y-1.5 text-xs leading-relaxed text-ink-soft">
            <p>{t.totals.group(model.partySize)}</p>
            <p>
              <EstBadge /> {t.totals.estimates}
            </p>
            <p>{rc.disclaimer}</p>
            <p>
              <span className="sr-only">{rc.attribution}: </span>
              {f.routing} © <a className="underline" href="https://www.openstreetmap.org/copyright">{f.contributors}</a> (OSRM) · {f.weather}:{" "}
              <a className="underline" href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0) · {f.tiles} ©{" "}
              <a className="underline" href="https://www.openstreetmap.org/copyright">{f.contributors}</a> · {f.fares}
            </p>
          </div>
        </div>
      </dialog>
    </div>
  );
}
