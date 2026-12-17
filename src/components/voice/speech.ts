/**
 * Pure helpers for voice input (no browser APIs here, so they are unit-tested).
 *
 * Noise handling has three layers:
 * 1. The microphone is opened with the browser's echo cancellation, noise suppression and auto gain.
 * 2. A voice-activity detector learns the room's background level for the first moments, then only
 *    counts sound clearly above it (and inside the speech band, see the filters in useVoiceInput) as speech.
 *    It stops listening after a short silence, so fans, traffic or TV don't keep the mic open.
 * 3. Recognised phrases the speech engine itself marks as very low confidence are dropped.
 */

/** BCP-47 tags for the prompt languages (Indian English for English and Hinglish, so Hinglish stays in Latin script). */
const SPEECH_LANG: Record<string, string> = {
  en: "en-IN",
  hinglish: "en-IN",
  hi: "hi-IN",
  kn: "kn-IN",
  ta: "ta-IN",
  te: "te-IN",
  bn: "bn-IN",
  mr: "mr-IN",
};

export function speechLang(code: string | null | undefined): string {
  return SPEECH_LANG[code ?? ""] ?? "en-IN";
}

/** Append spoken text to what was already typed, with single spaces. */
export function joinTranscript(base: string, spoken: string): string {
  const s = spoken.replace(/\s+/g, " ").trim();
  const b = base.replace(/\s+$/, "");
  if (!s) return base;
  return b ? `${b} ${s}` : s;
}

/** Keep a recognised phrase unless the engine reports it as very unlikely (often a noise burst). 0 means "not reported". */
export function acceptPhrase(transcript: string, confidence: number): boolean {
  if (!transcript.trim()) return false;
  return !(confidence > 0 && confidence < 0.2);
}

export interface VadState {
  startedAt: number;
  lastAt: number;
  floor: number; // learned background level (RMS)
  heard: boolean; // speech detected at least once
  lastVoiceAt: number;
}

export interface VadOptions {
  calibrateMs: number;
  silenceMs: number; // stop this long after the last speech
  noSpeechMs: number; // give up if nobody speaks
  maxMs: number; // hard cap per utterance
}

export const VAD_DEFAULTS: VadOptions = { calibrateMs: 400, silenceMs: 1800, noSpeechMs: 8000, maxMs: 45_000 };

/** Time constants (ms) for learning the background: fast while calibrating, slow during quiet, very slow while loud. */
const TAU_CALIBRATE = 120;
const TAU_QUIET = 1500;
const TAU_LOUD = 12_000;

export function vadStart(now: number): VadState {
  return { startedAt: now, lastAt: now, floor: 0, heard: false, lastVoiceAt: now };
}

export interface VadResult {
  state: VadState;
  speaking: boolean;
  level: number; // 0..1, for the meter (how far above the background)
  stop: null | "silence" | "no-speech" | "max";
}

const ease = (from: number, to: number, dt: number, tau: number) => from + (to - from) * (1 - Math.exp(-Math.max(0, dt) / tau));

/**
 * One step of the voice-activity detector, fed the current RMS (0..1) of the filtered microphone signal.
 * Frame-rate independent: adaptation uses the time since the previous step.
 */
export function vadStep(prev: VadState, rms: number, now: number, o: VadOptions = VAD_DEFAULTS): VadResult {
  const elapsed = now - prev.startedAt;
  const dt = now - prev.lastAt;
  if (elapsed < o.calibrateMs) {
    const floor = prev.floor === 0 ? rms : ease(prev.floor, rms, dt, TAU_CALIBRATE);
    return { state: { ...prev, lastAt: now, floor }, speaking: false, level: 0, stop: null };
  }
  const threshold = Math.max(prev.floor * 2.2, prev.floor + 0.012, 0.01);
  const speaking = rms > threshold;
  // Speech comes and goes; a steady sound (a fan switched on) slowly becomes the new background.
  const floor = ease(prev.floor, rms, dt, speaking ? TAU_LOUD : TAU_QUIET);
  const state: VadState = { ...prev, lastAt: now, floor };
  if (speaking) {
    state.heard = true;
    state.lastVoiceAt = now;
  }
  const level = Math.max(0, Math.min(1, (rms - prev.floor) / (threshold * 3)));
  let stop: VadResult["stop"] = null;
  if (elapsed > o.maxMs) stop = "max";
  else if (state.heard && now - state.lastVoiceAt > o.silenceMs) stop = "silence";
  else if (!state.heard && elapsed > o.noSpeechMs) stop = "no-speech";
  return { state, speaking, level, stop };
}

/** Friendly messages for SpeechRecognition error codes. */
export function voiceErrorMessage(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow it in your browser's site settings to use voice.";
    case "audio-capture":
      return "No microphone found.";
    case "network":
      return "Voice needs an internet connection.";
    case "no-speech":
      return "Didn't catch that — tap the mic and try again.";
    case "language-not-supported":
      return "Voice isn't available in this language on your browser. Try English.";
    case "aborted":
      return "";
    default:
      return "Voice stopped unexpectedly. Please try again.";
  }
}
