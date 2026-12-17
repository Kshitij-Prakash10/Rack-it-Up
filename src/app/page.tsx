import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthTabs } from "@/components/account/AuthTabs";
import { seedCoverage } from "@/components/home/coverage";
import { RouteRibbon } from "@/components/travel/RouteRibbon";
import { TypedPrompt } from "@/components/travel/TypedPrompt";
import { cityName } from "@/i18n/names";
import { cityLabel } from "@/lib/seed/cities";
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
  const L = t.landing;
  const notice = firstParam((await props.searchParams).error);
  const stops = (["bengaluru", "mysuru", "goa", "mumbai"] as const).map((c) => cityName(t, c, cityLabel(c)));
  const modules = [
    { label: t.nav.plan, dot: "bg-auto" },
    { label: t.nav.move, dot: "bg-metro" },
    { label: t.nav.match, dot: "bg-leaf" },
  ];
  return (
    <div className="relative isolate">
      {/* Warm sunrise wash behind the hero; drifts once on load, static under reduced motion. */}
      <div aria-hidden className="sj-sunrise pointer-events-none absolute -left-24 -top-24 -z-10 h-[420px] w-[min(520px,90vw)] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-auto)_55%,transparent),transparent)] opacity-70 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute right-0 top-40 -z-10 h-[340px] w-[min(380px,80vw)] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-metro)_40%,transparent),transparent)] opacity-60 blur-2xl" />

      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_410px] lg:gap-12 lg:pt-6">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs font-bold">
            <span aria-hidden className="sj-live-dot h-2 w-2 rounded-full bg-leaf" />
            {L.pill}
          </p>
          <h1 className="mt-5 font-display text-[clamp(2.9rem,7vw,4.6rem)] font-extrabold leading-[0.9] tracking-[-0.035em]">
            SmartJourney<span className="block">AI</span>
          </h1>
          {/* Plan → Move → Match as a three-station line, the same language as the header. */}
          <ol aria-label="Plan, Move, Match" className="mt-5 flex max-w-sm items-center">
            {modules.map((m, i) => (
              <li key={m.label} className="flex flex-1 items-center last:flex-none">
                <span className="flex items-center gap-2 font-display text-sm font-extrabold">
                  <span aria-hidden className={`h-3.5 w-3.5 rounded-full border-[3px] border-ink ${m.dot}`} />
                  {m.label}
                </span>
                {i < modules.length - 1 ? <span aria-hidden className="mx-3 h-[3px] flex-1 rounded-full bg-ink/80" /> : null}
              </li>
            ))}
          </ol>
          <p className="mt-6 font-display text-2xl font-extrabold text-metro sm:text-3xl">{t.home.title}</p>
          <p className="mt-3 max-w-xl leading-relaxed text-ink-soft sm:text-lg">{L.lede}</p>
          <div className="mt-6 max-w-xl">
            <TypedPrompt prompts={L.prompts} label={L.typeIt} />
          </div>
          <div className="mt-6 flex flex-wrap items-start gap-3">
            <ButtonLink href="/home" variant="primary">{L.getStarted}</ButtonLink>
            <div className="flex flex-col gap-1">
              <ButtonLink href={planHref(PRIYA_PROMPT)} variant="secondary">{demo.open}</ButtonLink>
              <span className="px-2 text-[11px] font-medium text-ink-soft">
                2 days · {cityName(t, "bengaluru", cityLabel("bengaluru"))} · Night rules on
              </span>
            </div>
          </div>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-semibold text-ink-soft">
            {L.checks(seedCoverage().move.length).map((c) => (
              <li key={c} className="inline-flex items-center gap-1.5"><span aria-hidden className="text-leaf">✓</span>{c}</li>
            ))}
          </ul>
        </div>
        <AuthTabs enabled google={googleEnabled()} notice={notice} />
      </div>

      <div className="mt-10">
        <RouteRibbon stops={stops} label={t.travel.routeLabel} />
      </div>
    </div>
  );
}
