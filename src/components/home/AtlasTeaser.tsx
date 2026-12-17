"use client";

import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/client";
import type { AtlasState } from "@/features/explore/atlas";
import { TileMap } from "../explore/TileMap";
import { ButtonLink } from "../ui";

/** The Explore tile map on the front page: a tap opens that state. */
export function AtlasTeaser({ states, title, titleEm }: { states: AtlasState[]; title: string; titleEm: string }) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <section aria-labelledby="atlas-heading" className="sj-reveal grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <h2 id="atlas-heading" className="font-display text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl">
          {title} <span className="text-metro">{titleEm}</span>
        </h2>
        <p className="mt-4 max-w-md leading-relaxed text-ink-soft">{t.titles.exploreDesc}</p>
        <ButtonLink href="/explore" variant="primary" className="mt-6">{t.homePage.openAtlas} <span aria-hidden>→</span></ButtonLink>
      </div>
      <TileMap states={states} selectedId={null} region={null} onSelect={(id) => router.push(`/explore?state=${id}`)} />
    </section>
  );
}
