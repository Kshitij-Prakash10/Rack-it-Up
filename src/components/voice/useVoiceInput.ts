"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { acceptPhrase, vadStart, vadStep, voiceErrorMessage, type VadState } from "./speech";

/* Minimal typings for the Web Speech API (not in TypeScript's DOM lib everywhere). */
interface RecognitionAlternative { transcript: string; confidence: number }
interface RecognitionResult { isFinal: boolean; length: number; [i: number]: RecognitionAlternative }
interface RecognitionEvent { resultIndex: number; results: { length: number; [i: number]: RecognitionResult } }
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: (track?: MediaStreamTrack) => void;
  stop: () => void;
  abort: () => void;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noop = () => () => undefined;

/** Is voice input available in this browser? (false on the server, so hydration matches) */
export function useVoiceSupported(): boolean {
  return useSyncExternalStore(noop, () => recognitionCtor() !== null && Boolean(navigator.mediaDevices?.getUserMedia), () => false);
}

export interface VoiceUpdate {
  /** Confirmed words so far in this session. */
  final: string;
  /** Words still being recognised (may change). */
  interim: string;
  done: boolean;
}

/**
 * Speech-to-text with background-noise handling:
 * - opens the mic with echo cancellation, noise suppression and auto gain (browser DSP);
 * - band-passes it to the speech range (~120–4,000 Hz) and runs a voice-activity detector on it,
 *   which auto-stops after a pause and gives up if nobody speaks;
 * - where the browser can take a microphone track, recognition listens to that cleaned track.
 */
export function useVoiceInput({ lang, onUpdate }: { lang: string; onUpdate: (u: VoiceUpdate) => void }) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState("");
  const live = useRef<{ rec: Recognition; stream: MediaStream; ctx: AudioContext; raf: number; final: string; ended: boolean } | null>(null);
  const update = useRef(onUpdate);
  useEffect(() => {
    update.current = onUpdate;
  }, [onUpdate]);

  const cleanup = useCallback(() => {
    const s = live.current;
    if (!s) return;
    live.current = null;
    cancelAnimationFrame(s.raf);
    s.stream.getTracks().forEach((t) => t.stop());
    void s.ctx.close().catch(() => undefined);
    setListening(false);
    setSpeaking(false);
    setLevel(0);
  }, []);

  const stop = useCallback(() => {
    // stop() (not abort) lets the engine deliver its last words; onend then cleans up.
    live.current?.rec.stop();
  }, []);

  const start = useCallback(async () => {
    const Ctor = recognitionCtor();
    if (!Ctor || live.current) return;
    setError("");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      });
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      setError(voiceErrorMessage(name === "NotFoundError" ? "audio-capture" : "not-allowed"));
      return;
    }

    // Meter + voice-activity detection on the speech band only.
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const high = ctx.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 120; // fans, AC hum, traffic rumble
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 4000; // hiss and clatter above most speech energy
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    src.connect(high).connect(low).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    const session = { rec, stream, ctx, raf: 0, final: "", ended: false };
    live.current = session;
    setListening(true);

    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const alt = r[0];
        if (!alt) continue;
        if (r.isFinal) {
          if (acceptPhrase(alt.transcript, alt.confidence)) session.final = `${session.final} ${alt.transcript}`.trim();
        } else interim += alt.transcript;
      }
      update.current({ final: session.final, interim: interim.trim(), done: false });
    };
    rec.onerror = (e) => {
      const msg = voiceErrorMessage(e.error);
      if (msg) setError(msg);
    };
    rec.onend = () => {
      if (session.ended) return;
      session.ended = true;
      update.current({ final: session.final, interim: "", done: true });
      if (live.current === session) cleanup();
    };

    let vad: VadState = vadStart(performance.now());
    let lastUi = 0;
    const tick = () => {
      if (live.current !== session) return;
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const now = performance.now();
      const r = vadStep(vad, Math.sqrt(sum / buf.length), now);
      vad = r.state;
      if (now - lastUi > 80) {
        lastUi = now;
        setLevel(r.level);
        setSpeaking(r.speaking);
      }
      if (r.stop) {
        if (r.stop === "no-speech") setError(voiceErrorMessage("no-speech"));
        rec.stop();
        return;
      }
      session.raf = requestAnimationFrame(tick);
    };
    session.raf = requestAnimationFrame(tick);

    // Newer engines accept the (noise-suppressed) track; older ones ignore the argument or throw.
    try {
      rec.start(stream.getAudioTracks()[0]);
    } catch {
      try {
        rec.start();
      } catch {
        setError(voiceErrorMessage("unknown"));
        cleanup();
      }
    }
  }, [cleanup, lang]);

  useEffect(() => () => {
    live.current?.rec.abort();
    cleanup();
  }, [cleanup]);

  // Escape stops listening.
  useEffect(() => {
    if (!listening) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") stop();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listening, stop]);

  return { listening, speaking, level, error, start, stop, toggle: () => (live.current ? stop() : void start()) };
}
