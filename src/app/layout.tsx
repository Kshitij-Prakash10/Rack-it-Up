import type { Metadata, Viewport } from "next";
import { Baloo_Tamma_2, Baloo_Tammudu_2, Bricolage_Grotesque, Instrument_Sans, Mukta, Mukta_Malar } from "next/font/google";
import { LiveBackground } from "@/components/background/LiveBackground";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { BackBar } from "@/components/site/BackBar";
import { SessionProvider } from "@/components/site/SessionProvider";
import { MobileNav } from "@/components/site/MobileNav";
import { Sidebar } from "@/components/site/Sidebar";
import { I18nProvider } from "@/i18n/client";
import { THEME_COLOR } from "@/i18n/config";
import { cookies } from "next/headers";
import { MOTION_COOKIE } from "@/components/motion/lessMotion";
import { getMessages, getTheme } from "@/i18n/server";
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

/** The browser bar follows the page background (THEME_COLOR), and the chosen theme when there is one. */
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
  const motion = jar.get(MOTION_COOKIE)?.value === "reduce" ? "reduce" : undefined;
  return (
    <html
      lang={locale}
      data-theme={theme ?? undefined}
      data-motion={motion}
      className={`${display.variable} ${body.variable} ${devanagari.variable} ${kannada.variable} ${tamil.variable} ${telugu.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale}>
          <SessionProvider>
            <LiveBackground />
            <Header theme={theme} />
            <div className="flex flex-1">
              <Sidebar />
              <div className="flex min-w-0 flex-1 flex-col">
                <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pt-7 lg:pb-8">
                  <BackBar />
                  {children}
                </main>
                <Footer />
              </div>
            </div>
            <MobileNav />
          </SessionProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
