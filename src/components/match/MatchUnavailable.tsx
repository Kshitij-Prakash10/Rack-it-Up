"use client";

import { useI18n } from "@/i18n/client";
import { ButtonLink, Card } from "../ui";
import { MATCH_COPY } from "./copy";

/** Honest state for links Match can't serve: another city, or places/time it can't read. */
export function MatchUnavailable({ reason, moveHref }: { reason: "city" | "malformed"; moveHref: string }) {
  const { t, locale } = useI18n();
  const k = MATCH_COPY[locale];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-extrabold sm:text-5xl">{t.match.title}</h1>
        <p className="mt-2 max-w-xl text-ink-soft">{t.match.lede}</p>
      </div>
      <Card className="space-y-3 p-5" aria-labelledby="match-unavailable">
        <p className="inline-block rounded-full border border-auto-deep/30 bg-auto/30 px-2.5 py-0.5 text-xs font-semibold text-ink">{k.scopeTitle}</p>
        <h2 id="match-unavailable" className="text-xl font-extrabold">
          {k.unavailableTitle}
        </h2>
        <p className="max-w-2xl text-ink-soft">{reason === "city" ? k.unavailableCity : k.unavailableMalformed}</p>
        <div className="flex flex-wrap gap-2 pt-1">
          <ButtonLink href={moveHref} variant="primary">
            {k.backToMove}
          </ButtonLink>
          <ButtonLink href="/match">{k.tryDemo}</ButtonLink>
        </div>
      </Card>
    </div>
  );
}
