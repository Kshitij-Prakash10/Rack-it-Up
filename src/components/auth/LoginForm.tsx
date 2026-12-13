"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "./AuthProvider";
import { DEMO_USER } from "./authStore";

export function LoginForm() {
  const router = useRouter();
  const { login, loginAsDemo } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    window.setTimeout(() => {
      const res = login(email, password);
      if (!res.ok) {
        setError(res.error);
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    }, 280);
  }

  function handleDemoLogin() {
    setError(null);
    setLoading(true);
    window.setTimeout(() => {
      loginAsDemo();
      router.push("/");
      router.refresh();
    }, 220);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-[1.85rem]">
          Log in to your account
        </h2>
        <p className="mt-1.5 text-sm text-ink-soft">
          Enter your email and password to start planning your next trip.
        </p>
      </div>

      {/* Quick Demo Sign-in */}
      <button
        type="button"
        onClick={handleDemoLogin}
        disabled={loading}
        className="group flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-metro/35 bg-metro-soft/55 px-4 py-3 text-left transition-all hover:border-metro hover:bg-metro-soft disabled:opacity-60"
      >
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-auto text-sm font-extrabold text-ink ring-2 ring-ink/15">
            PS
          </span>
          <div>
            <p className="text-sm font-bold text-ink">Continue as Priya (Demo)</p>
            <p className="text-xs text-ink-soft">{DEMO_USER.email} · instant access</p>
          </div>
        </div>
        <span className="text-sm font-bold text-metro transition-transform group-hover:translate-x-0.5">
          →
        </span>
      </button>

      <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-ink-soft">
        <span className="h-px flex-1 bg-line" />
        or with email
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-ink">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@college.edu"
            className="w-full rounded-xl border border-line bg-paper/70 px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-soft/60 transition-colors focus:border-metro focus:bg-card focus:outline-none focus:ring-3 focus:ring-metro/15"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="block text-sm font-semibold text-ink">
              Password
            </label>
            <span className="text-xs text-ink-soft">Demo mode: stored locally</span>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-line bg-paper/70 px-3.5 py-2.5 pr-16 text-[15px] text-ink placeholder:text-ink-soft/60 transition-colors focus:border-metro focus:bg-card focus:outline-none focus:ring-3 focus:ring-metro/15"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-ink-soft hover:bg-line/50 hover:text-ink"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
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
          className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-[15px] font-bold text-white shadow-sm transition-all hover:bg-metro disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Signing in…
            </>
          ) : (
            "Log in"
          )}
        </button>
      </form>

      <p className="text-center text-sm text-ink-soft">
        New to SmartJourney AI?{" "}
        <Link href="/signup" className="font-bold text-metro underline-offset-4 hover:underline">
          Create a free account
        </Link>
      </p>
    </div>
  );
}
