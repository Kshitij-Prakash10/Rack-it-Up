"use client";

import { useAuth } from "./AuthProvider";
import { AuthShell } from "./AuthShell";

export function HomeGate({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();

  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-5xl py-6">
        <div className="skeleton h-[520px] w-full rounded-[28px]" />
      </div>
    );
  }

  if (!user) {
    return <AuthShell mode="login" />;
  }

  return <>{children}</>;
}
