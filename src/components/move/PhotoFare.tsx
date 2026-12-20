"use client";

import { useEffect, useRef, useState } from "react";
import type { PhotoVerdict } from "@/features/transport/photoFare";
import type { FareCheck } from "@/features/transport/vehicles";
import type { TransportRequestInput } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { ApiClientError, postJson } from "../api";
import { formatInr } from "../format";
import { Badge, Spinner } from "../ui";
import { PHOTO_COPY } from "./photoCopy";
import { createRequestGate } from "./resolve";

const SAMPLE_SRC = "/samples/taxi-meter-sample.jpg";
const MAX_SIDE = 1280;

/** Shrink a photo to at most 1280 px on its long side, as JPEG base64 (phones shoot 4000 px images). */
async function toJpegBase64(blob: Blob): Promise<{ base64: string; preview: string }> {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const preview = canvas.toDataURL("image/jpeg", 0.85);
  return { base64: preview.split(",")[1], preview };
}

/** The sample is sent byte-for-byte, so the server can recognise it when no model can read images. */
async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

type State =
  | { status: "idle" }
  | { status: "busy"; preview: string }
  | { status: "done"; preview: string; result: PhotoVerdict }
  | { status: "error"; preview: string | null; message: string };

/** Snap a meter, app quote or fare chart. AI reads the fare; code judges it. */
export function PhotoFare({ request, renderVerdict, embedded = false }: {
  request: TransportRequestInput;
  renderVerdict: (check: FareCheck) => React.ReactNode;
  embedded?: boolean;
}) {
  const { t, locale } = useI18n();
  const c = PHOTO_COPY[locale];
  const [state, setState] = useState<State>({ status: "idle" });
  const [gate] = useState(createRequestGate);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => gate.invalidate(), [gate]);

  async function send(base64: string, mediaType: "image/jpeg" | "image/png" | "image/webp", preview: string) {
    const ticket = gate.begin();
    setState({ status: "busy", preview });
    try {
      const result = await postJson<PhotoVerdict>("/api/transport/fare-photo", { ...request, image: base64, mediaType }, { signal: ticket.signal, timeoutMs: 40_000 });
      if (ticket.current()) setState({ status: "done", preview, result });
    } catch (e) {
      if (!ticket.current()) return;
      const message = e instanceof ApiClientError
        ? e.code === "photo_unavailable" ? c.unavailable : e.code === "body_too_large" ? c.tooBig : c.failed
        : c.failed;
      setState({ status: "error", preview, message });
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    try {
      const { base64, preview } = await toJpegBase64(file);
      await send(base64, "image/jpeg", preview);
    } catch {
      setState({ status: "error", preview: null, message: c.failed });
    }
  }

  async function onSample() {
    try {
      const blob = await (await fetch(SAMPLE_SRC)).blob();
      await send(await blobToBase64(blob), "image/jpeg", SAMPLE_SRC);
    } catch {
      setState({ status: "error", preview: SAMPLE_SRC, message: c.failed });
    }
  }

  const preview = state.status === "idle" ? null : state.preview;
  const busy = state.status === "busy";

  return (
    <section className={embedded ? "pt-1" : "mt-4 border-t border-line pt-4"} aria-labelledby={embedded ? undefined : "photo-fare-title"}>
      {!embedded ? <h3 id="photo-fare-title" className="font-bold">{c.title}</h3> : null}
      <p className={`${embedded ? "" : "mt-1"} text-sm text-ink-soft`}>{c.lede}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="press rounded-full bg-metro px-4 py-2 text-sm font-bold text-card disabled:opacity-60"
        >
          {c.pick}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void onSample()}
          className="press rounded-full border border-line bg-paper px-4 py-2 text-sm font-bold disabled:opacity-60"
        >
          {c.sample}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      <div role="status" aria-live="polite">
        {preview ? (
          <div className="mt-3 flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local data URL or the bundled sample */}
            <img src={preview} alt="" className="h-20 w-28 shrink-0 rounded-xl border border-line object-cover" />
            <div className="min-w-0 flex-1 text-sm">
              {preview === SAMPLE_SRC ? <p className="text-xs text-ink-soft">{c.sampleNote}</p> : null}
              {busy ? <p className="flex items-center gap-2 font-semibold"><Spinner /> {c.reading}</p> : null}
              {state.status === "error" ? <p className="text-signal">{state.message}</p> : null}
              {state.status === "done" ? (
                <>
                  <p className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold">{c.read}:</span>
                    <Badge tone={state.result.source === "live" ? "metro" : "neutral"}>
                      {state.result.source === "live" ? c.liveBadge : c.sampleBadge}
                    </Badge>
                  </p>
                  <p className="mt-0.5">
                    {[
                      c.kinds[state.result.read.kind],
                      state.result.read.vehicle === "auto" ? t.modes.auto : state.result.read.vehicle === "cab" || state.result.read.vehicle === "taxi" ? t.modes.cab : null,
                      state.result.read.amountInr !== null ? formatInr(state.result.read.amountInr) : null,
                      state.result.read.distanceKm !== null ? `${state.result.read.distanceKm} km` : null,
                    ].filter(Boolean).join(" · ")}
                  </p>
                </>
              ) : null}
            </div>
          </div>
        ) : null}
        {state.status === "done" && state.result.check ? renderVerdict(state.result.check) : null}
        {state.status === "done" && !state.result.check && state.result.reason !== "ok" ? (
          <p className="mt-2 text-sm text-ink-soft">{c.reasons[state.result.reason]}</p>
        ) : null}
      </div>

      <p className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
        <span>{c.privacy}</span>
        <span className="rounded-full bg-paper px-2 py-0.5 font-semibold">🧮 {c.split}</span>
      </p>
    </section>
  );
}
