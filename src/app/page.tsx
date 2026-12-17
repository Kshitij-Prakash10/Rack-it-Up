import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account/AccountForm";
import { DEMO_COPY } from "@/components/home/demoCopy";
import { planHref } from "@/components/home/examples";
import { ButtonLink } from "@/components/ui";
import { firstParam } from "@/components/format";
import { getMessages } from "@/i18n/server";
import { googleEnabled } from "@/lib/accounts/google";
import { accountDatabase, accountsEnabled, findAccountForSession, sessionCookie } from "@/lib/accounts/store";

/** The hero journey (docs/DEMO_AND_PITCH.md). Kept in English so the rule-based parser reads it too. */
const PRIYA_PROMPT = "Airport to Indiranagar at 10 pm, 2 days, ₹3,000 budget";

/** Check the session itself, not just the cookie: an expired one must still reach the form. */
async function signedIn(): Promise<boolean> {
  const token = (await cookies()).get(sessionCookie.name)?.value;
  if (!token) return false;
  try {
    return (await findAccountForSession(await accountDatabase(), token)) !== null;
  } catch {
    return false;
  }
}

/** Front page: sign in, create an account, or continue as a guest. The app's home is /home. */
export default async function FrontPage(props: PageProps<"/">) {
  // With accounts switched off there is nothing to sign in to.
  if (!accountsEnabled() || (await signedIn())) redirect("/home");
  const { t, locale } = await getMessages();
  const demo = DEMO_COPY[locale];
  return (
    <div className="grid items-center gap-8 lg:min-h-[60vh] lg:grid-cols-2 lg:gap-12">
      <div>
        <p className="font-display text-sm font-bold text-metro">{t.home.tagline}</p>
        <p className="mt-2 font-display text-4xl font-extrabold leading-tight sm:text-5xl">{t.home.title}</p>
        <p className="mt-3 hidden max-w-xl text-ink-soft sm:block sm:text-lg">{t.home.lede}</p>
        <div className="mt-5 max-w-xl rounded-[20px] border border-metro/20 bg-metro-soft/65 p-4">
          <p className="text-sm font-bold text-metro">{demo.kicker}</p>
          <p className="mt-1">{demo.story}</p>
          <ButtonLink href={planHref(PRIYA_PROMPT)} className="mt-3">{demo.open} <span aria-hidden>→</span></ButtonLink>
        </div>
      </div>
      <AccountForm mode="login" enabled google={googleEnabled()} notice={firstParam((await props.searchParams).error)} />
    </div>
  );
}
