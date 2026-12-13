import { NextRequest, NextResponse } from "next/server";

const ITC_MAP: Record<string, string> = {
  hi: "hi-t-i0-und",
  kn: "kn-t-i0-und",
  ta: "ta-t-i0-und",
  te: "te-t-i0-und",
  bn: "bn-t-i0-und",
  mr: "mr-t-i0-und",
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const text = (searchParams.get("text") ?? "").trim();
  const lang = (searchParams.get("lang") ?? "").trim();

  const itc = ITC_MAP[lang];
  if (!text || !itc || text.length > 80 || !/^[a-zA-Z]+$/.test(text)) {
    return NextResponse.json({ result: text });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = `https://inputtools.google.com/request?text=${encodeURIComponent(
      text,
    )}&itc=${encodeURIComponent(itc)}&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8&app=demopage`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (
        Array.isArray(data) &&
        data[0] === "SUCCESS" &&
        Array.isArray(data[1]) &&
        Array.isArray(data[1][0]) &&
        Array.isArray(data[1][0][1]) &&
        typeof data[1][0][1][0] === "string"
      ) {
        return NextResponse.json({ result: data[1][0][1][0], source: "google" });
      }
    }
  } catch {
    // Graceful fallback below
  }

  return NextResponse.json({ result: text, source: "fallback" });
}
