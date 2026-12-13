import type { Metadata } from "next";
import { AuthPanel } from "@/components/auth/AuthPanel";

export const metadata: Metadata = { title: "Sign in" };

function safeNext(value: string | string[] | undefined) {
  const path = Array.isArray(value) ? value[0] : value;
  return path && path.startsWith("/") && !path.startsWith("//") && !path.includes("\\") ? path : "/saved";
}

const errors: Record<string, string> = {
  confirmation: "That confirmation link is invalid or has expired. Try signing up again to get a fresh one.",
  configuration: "Accounts are not configured yet. Follow supabase/README.md, then restart the app.",
};

function messageFor(value: string | string[] | undefined) {
  const code = Array.isArray(value) ? value[0] : value;
  return code ? (errors[code] ?? null) : null;
}

export default async function LoginPage(props: PageProps<"/login">) {
  const params = await props.searchParams;
  return <AuthPanel mode="login" nextPath={safeNext(params.next)} initialError={messageFor(params.error)} />;
}
