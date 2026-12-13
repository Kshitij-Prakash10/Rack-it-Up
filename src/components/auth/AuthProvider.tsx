"use client";

import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import {
  type AuthUser,
  DEMO_USER,
  type SignupInput,
  authenticateLocalUser,
  readSession,
  registerLocalUser,
  writeSession,
} from "./authStore";

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean;
  login: (email: string, password: string) => { ok: true; user: AuthUser } | { ok: false; error: string };
  signup: (input: SignupInput) => { ok: true; user: AuthUser } | { ok: false; error: string };
  loginAsDemo: () => AuthUser;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const listeners = new Set<() => void>();
let cachedRawSession: string | null | undefined = undefined;
let cachedUser: AuthUser | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === "sj_demo_session_v1") {
      cachedRawSession = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function notify() {
  cachedRawSession = undefined;
  listeners.forEach((listener) => listener());
}

function getUserSnapshot(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem("sj_demo_session_v1");
    if (raw === cachedRawSession) return cachedUser;
    cachedRawSession = raw;
    cachedUser = readSession();
    return cachedUser;
  } catch {
    return null;
  }
}

function getServerUserSnapshot(): AuthUser | null {
  return null;
}

function getReadySnapshot(): boolean {
  return true;
}

function getServerReadySnapshot(): boolean {
  return false;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const user = useSyncExternalStore(subscribe, getUserSnapshot, getServerUserSnapshot);
  const ready = useSyncExternalStore(subscribe, getReadySnapshot, getServerReadySnapshot);

  const login = useCallback((email: string, password: string) => {
    const res = authenticateLocalUser(email, password);
    if (res.ok) notify();
    return res;
  }, []);

  const signup = useCallback((input: SignupInput) => {
    const res = registerLocalUser(input);
    if (res.ok) notify();
    return res;
  }, []);

  const loginAsDemo = useCallback(() => {
    writeSession(DEMO_USER);
    notify();
    return DEMO_USER;
  }, []);

  const logout = useCallback(() => {
    writeSession(null);
    notify();
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, login, signup, loginAsDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
