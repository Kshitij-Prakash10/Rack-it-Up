"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useAuth } from "./AuthProvider";
import {
  CITIES,
  TRAVEL_PREFERENCES,
  type TravelPreference,
  getInitials,
} from "./authStore";

function evaluatePassword(pw: string) {
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;

  const labels = ["Too short", "Weak", "Fair", "Good", "Strong"] as const;
  const barColors = [
    "bg-signal",
    "bg-signal",
    "bg-auto-deep",
    "bg-leaf",
    "bg-leaf",
  ] as const;

  return {
    score,
    label: pw.length === 0 ? "" : labels[score],
    color: barColors[score],
  };
}

export function SignupForm() {
  const router = useRouter();
  const { signup } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState<string>(CITIES[0]);
  const [college, setCollege] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [preferences, setPreferences] = useState<TravelPreference["id"][]>([
    "budget",
    "night-safe",
  ]);
  const [isAdult, setIsAdult] = useState(true);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const initials = useMemo(() => getInitials(name), [name]);
  const pwStrength = useMemo(() => evaluatePassword(password), [password]);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  function togglePreference(id: TravelPreference["id"]) {
    setPreferences((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match. Please double-check.");
      return;
    }
    if (!agreedTerms) {
      setError("Please agree to the demo terms to continue.");
      return;
    }

    setLoading(true);
    window.setTimeout(() => {
      const res = signup({
        name,
        email,
        password,
        city,
        college,
        preferences,
        isAdult,
      });
      if (!res.ok) {
        setError(res.error);
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    }, 360);
  }

  return (
    <div className="space-y-5">
      {/* Live greeting header with dynamic initials badge */}
      <div className="flex items-center gap-3.5">
        <div
          aria-hidden
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-metro via-ink to-ink text-base font-extrabold text-auto shadow-md transition-transform"
        >
          {initials}
        </div>
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-[1.8rem]">
            {name.trim() ? `Hey ${name.trim().split(/\s+/)[0]}, let's go!` : "Create your account"}
          </h2>
          <p className="text-sm text-ink-soft">
            Personalize your budget, safety & commute style in seconds.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Name + Email row */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-name" className="mb-1.5 block text-sm font-semibold text-ink">
              Full name <span className="text-signal">*</span>
            </label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ananya Rao"
              className="w-full rounded-xl border border-line bg-paper/70 px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-soft/55 transition-colors focus:border-metro focus:bg-card focus:outline-none focus:ring-3 focus:ring-metro/15"
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="mb-1.5 block text-sm font-semibold text-ink">
              Email address <span className="text-signal">*</span>
            </label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu"
              className="w-full rounded-xl border border-line bg-paper/70 px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-soft/55 transition-colors focus:border-metro focus:bg-card focus:outline-none focus:ring-3 focus:ring-metro/15"
            />
          </div>
        </div>

        {/* City + College row */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-city" className="mb-1.5 block text-sm font-semibold text-ink">
              Home city
            </label>
            <select
              id="signup-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper/70 px-3.5 py-2.5 text-[15px] text-ink transition-colors focus:border-metro focus:bg-card focus:outline-none focus:ring-3 focus:ring-metro/15"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="signup-college" className="mb-1.5 block text-sm font-semibold text-ink">
              College / Workplace{" "}
              <span className="font-normal text-ink-soft">(optional)</span>
            </label>
            <input
              id="signup-college"
              type="text"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              placeholder="Helps with ride Match"
              className="w-full rounded-xl border border-line bg-paper/70 px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-soft/55 transition-colors focus:border-metro focus:bg-card focus:outline-none focus:ring-3 focus:ring-metro/15"
            />
          </div>
        </div>

        {/* Password + Confirm row */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-password" className="mb-1.5 block text-sm font-semibold text-ink">
              Password <span className="text-signal">*</span>
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full rounded-xl border border-line bg-paper/70 px-3.5 py-2.5 pr-14 text-[15px] text-ink placeholder:text-ink-soft/55 transition-colors focus:border-metro focus:bg-card focus:outline-none focus:ring-3 focus:ring-metro/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-ink-soft hover:bg-line/50 hover:text-ink"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="signup-confirm" className="mb-1.5 block text-sm font-semibold text-ink">
              Confirm password <span className="text-signal">*</span>
            </label>
            <div className="relative">
              <input
                id="signup-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className={`w-full rounded-xl border bg-paper/70 px-3.5 py-2.5 pr-10 text-[15px] text-ink placeholder:text-ink-soft/55 transition-colors focus:bg-card focus:outline-none focus:ring-3 ${
                  confirmPassword.length === 0
                    ? "border-line focus:border-metro focus:ring-metro/15"
                    : passwordsMatch
                      ? "border-leaf focus:border-leaf focus:ring-leaf/15"
                      : "border-signal focus:border-signal focus:ring-signal/15"
                }`}
              />
              {confirmPassword.length > 0 && (
                <span
                  aria-label={passwordsMatch ? "Passwords match" : "Passwords do not match"}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold ${
                    passwordsMatch ? "text-leaf" : "text-signal"
                  }`}
                >
                  {passwordsMatch ? "✓" : "✕"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Password strength bar */}
        {password.length > 0 && (
          <div className="diff-in space-y-1">
            <div className="grid grid-cols-4 gap-1.5" aria-hidden>
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  className={`h-1.5 rounded-full transition-colors ${
                    pwStrength.score >= step ? pwStrength.color : "bg-line"
                  }`}
                />
              ))}
            </div>
            <p className="text-xs font-medium text-ink-soft">
              Password strength:{" "}
              <span
                className={`font-bold ${
                  pwStrength.score >= 3
                    ? "text-leaf"
                    : pwStrength.score === 2
                      ? "text-auto-deep"
                      : "text-signal"
                }`}
              >
                {pwStrength.label}
              </span>
            </p>
          </div>
        )}

        {/* Travel priority pills */}
        <div>
          <span className="mb-2 block text-sm font-semibold text-ink">
            What matters most on your rides?
          </span>
          <div className="flex flex-wrap gap-2">
            {TRAVEL_PREFERENCES.map((pref) => {
              const selected = preferences.includes(pref.id);
              return (
                <button
                  key={pref.id}
                  type="button"
                  onClick={() => togglePreference(pref.id)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                    selected
                      ? "border-metro bg-metro text-white shadow-sm"
                      : "border-line bg-paper text-ink-soft hover:border-metro/50 hover:text-ink"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`h-2 w-2 rounded-full ${
                      selected ? "bg-auto" : "bg-ink-soft/35"
                    }`}
                  />
                  {pref.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Safety & terms checkboxes */}
        <div className="space-y-2 rounded-2xl border border-line bg-paper/60 p-3.5 text-xs text-ink-soft">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={isAdult}
              onChange={(e) => setIsAdult(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-line accent-metro"
            />
            <span>
              I am <strong className="text-ink">18+</strong> (used to enable Match fare-splitting with verified-style peers).
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-line accent-metro"
            />
            <span>
              I understand this is a <strong className="text-ink">local browser demo</strong> — my account is saved only in this browser (no database).
            </span>
          </label>
        </div>

        {error && (
          <div
            role="alert"
            className="diff-in rounded-xl border border-signal/25 bg-signal-soft px-3.5 py-2.5 text-sm font-medium text-signal"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-metro via-[#5a2590] to-ink px-5 py-3 text-[15px] font-bold text-white shadow-md transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Creating your account…
            </>
          ) : (
            "Create free account →"
          )}
        </button>
      </form>

      <p className="text-center text-sm text-ink-soft">
        Already have an account?{" "}
        <Link href="/login" className="font-bold text-metro underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
