import { ViewTransition } from "react";
import type { Metadata, Viewport } from "next";
import { Baloo_Tamma_2, Baloo_Tammudu_2, Bricolage_Grotesque, Instrument_Sans, Mukta, Mukta_Malar } from "next/font/google";
import { CloudSync } from "@/components/account/saved/CloudSync";
import { LiveBackground } from "@/components/background/LiveBackground";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { I18nProvider } from "@/i18n/client";
import { THEME_COLOR } from "@/i18n/config";
import { getMessages, getTheme } from "@/i18n/server";
import { sessionCookie } from "@/lib/accounts/store";
import { cookies } from "next/headers";
import { MOTION_COOKIE } from "@/components/motion/lessMotion";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

const body = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

// Indic scripts: Latin glyphs still come from the faces above; these fill in Devanagari (Hindi, Marathi), Kannada, Tamil and Telugu,
// and the browser only downloads them when those characters appear on the page.
const devanagari = Mukta({
  variable: "--font-mukta",
  subsets: ["devanagari"],
  weight: ["400", "600", "800"],
  preload: false,
});

const kannada = Baloo_Tamma_2({
  variable: "--font-baloo-tamma",
  subsets: ["kannada"],
  weight: ["400", "600", "800"],
  preload: false,
});

const tamil = Mukta_Malar({
  variable: "--font-mukta-malar",
  subsets: ["tamil"],
  weight: ["400", "600", "800"],
  preload: false,
});

const telugu = Baloo_Tammudu_2({
  variable: "--font-baloo-tammudu",
  subsets: ["telugu"],
  weight: ["400", "600", "800"],
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return {
    title: {
      default: "SmartJourney AI — Plan → Move → Match",
      template: "%s · SmartJourney AI",
    },
    description: t.meta.description,
    // The preview card shown when a link is shared; the image is opengraph-image.png.
    openGraph: {
      type: "website",
      siteName: "SmartJourney AI",
      title: "SmartJourney AI — Plan → Move → Match",
      description: t.meta.description,
    },
    twitter: { card: "summary_large_image" },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const theme = await getTheme();
  return {
    themeColor: theme
      ? THEME_COLOR[theme]
      : [
          { media: "(prefers-color-scheme: light)", color: THEME_COLOR.light },
          { media: "(prefers-color-scheme: dark)", color: THEME_COLOR.dark },
        ],
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [{ locale }, theme, jar] = await Promise.all([getMessages(), getTheme(), cookies()]);
  const reduceMotion = jar.get(MOTION_COOKIE)?.value === "reduce";
  return (
    <html
      lang={locale}
      data-theme={theme ?? undefined}
      data-motion={reduceMotion ? "reduce" : undefined}
      className={`${display.variable} ${body.variable} ${devanagari.variable} ${kannada.variable} ${tamil.variable} ${telugu.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale}>
          <LiveBackground />
          <CloudSync signedIn={jar.has(sessionCookie.name)} />
          <Header theme={theme} />
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-6 pt-6 sm:pt-10">
            <ViewTransition
              enter={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}
              exit={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}
              default="none"
            >
              {children}
            </ViewTransition>
          </main>
          <Footer />
        </I18nProvider>
      </body>
    </html>
  );
}
