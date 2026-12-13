"use client";

export interface TravelPreference {
  id: "budget" | "eco" | "night-safe" | "fastest";
  label: string;
}

export const TRAVEL_PREFERENCES: TravelPreference[] = [
  { id: "budget", label: "Budget-first" },
  { id: "eco", label: "Eco & CO2" },
  { id: "night-safe", label: "Night-safe" },
  { id: "fastest", label: "Fastest" },
];

export const CITIES = [
  "Bengaluru",
  "Delhi NCR",
  "Mumbai",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Indore",
] as const;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  city: string;
  college?: string;
  preferences: TravelPreference["id"][];
  isAdult: boolean;
  createdAt: string;
  isDemo?: boolean;
}

interface StoredAccount extends AuthUser {
  password: string;
}

const ACCOUNTS_KEY = "sj_demo_accounts_v1";
const SESSION_KEY = "sj_demo_session_v1";

export const DEMO_USER: AuthUser = {
  id: "demo-priya",
  name: "Priya Sharma",
  email: "priya@smartjourney.demo",
  city: "Bengaluru",
  college: "IISc / Visiting Student",
  preferences: ["budget", "night-safe"],
  isAdult: true,
  createdAt: "2026-12-11T18:00:00.000Z",
  isDemo: true,
};

function readAccounts(): StoredAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function readSession(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.email === "string" ? (parsed as AuthUser) : null;
  } catch {
    return null;
  }
}

export function writeSession(user: AuthUser | null) {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  city: string;
  college?: string;
  preferences: TravelPreference["id"][];
  isAdult: boolean;
}

export function registerLocalUser(
  input: SignupInput,
): { ok: true; user: AuthUser } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  const accounts = readAccounts();
  if (accounts.some((a) => a.email === email)) {
    return {
      ok: false,
      error: "An account with this email already exists. Try logging in instead.",
    };
  }
  const user: AuthUser = {
    id: `u_${Date.now()}`,
    name: input.name.trim(),
    email,
    city: input.city,
    college: input.college?.trim() || undefined,
    preferences: input.preferences.length > 0 ? input.preferences : ["budget"],
    isAdult: input.isAdult,
    createdAt: new Date().toISOString(),
  };
  const next: StoredAccount[] = [...accounts, { ...user, password: input.password }];
  writeAccounts(next);
  writeSession(user);
  return { ok: true, user };
}

export function authenticateLocalUser(
  emailRaw: string,
  password: string,
): { ok: true; user: AuthUser } | { ok: false; error: string } {
  const email = emailRaw.trim().toLowerCase();
  if (email === DEMO_USER.email && (password === "demo1234" || password.length >= 6)) {
    writeSession(DEMO_USER);
    return { ok: true, user: DEMO_USER };
  }
  const accounts = readAccounts();
  const found = accounts.find((a) => a.email === email);
  if (!found) {
    return {
      ok: false,
      error: "No account found for that email. Create one on the Sign up tab or try the demo login.",
    };
  }
  if (found.password !== password) {
    return { ok: false, error: "Incorrect password. Please try again." };
  }
  const { password: _unused, ...user } = found;
  void _unused;
  writeSession(user);
  return { ok: true, user };
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "SJ";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
