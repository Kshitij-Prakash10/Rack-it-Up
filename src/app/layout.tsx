import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { PreferencesProvider } from "@/components/site/PreferencesProvider";
import { createSupabaseServerClient } from "@/lib/supabase/server";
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

export const metadata: Metadata = {
  title: {
    default: "SmartJourney AI — Plan → Move → Match",
    template: "%s · SmartJourney AI",
  },
  description:
    "A neutral, budget-first travel co-pilot for India. Plan a trip from one Hinglish or English sentence, compare metro, bus, auto, cab and walking on rupees, time, traffic and CO2 — with a reason — and find demo companions on the same leg.",
};

export const viewport: Viewport = {
  themeColor: "#f6f4fa",
};

const themeInitScript = "try{var t=localStorage.getItem('sj-theme');var d=t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light'}catch{}";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  let isSignedIn = false;
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { data } = await supabase.auth.getClaims();
    isSignedIn = Boolean(data?.claims?.sub);
  }

  return (
    <html lang="en-IN" suppressHydrationWarning className={display.variable + " " + body.variable + " h-full antialiased"}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <PreferencesProvider>
          <Header isSignedIn={isSignedIn} />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-6 pt-6 sm:pt-10">{children}</main>
          <Footer />
        </PreferencesProvider>
      </body>
    </html>
  );
}
