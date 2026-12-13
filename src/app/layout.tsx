import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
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
    "A neutral, budget-first travel co-pilot for India. Plan a trip from one Hinglish or English sentence, compare metro, bus, auto, cab and walking on ₹, time, traffic and CO2 — with a reason — and find students on the same leg to split the ride.",
};

export const viewport: Viewport = {
  themeColor: "#f6f4fa",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('sj_theme');if(t==='dark'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          <Header />
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-6 pt-6 sm:pt-10">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
