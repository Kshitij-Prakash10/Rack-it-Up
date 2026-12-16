"use client";

import { useI18n } from "@/i18n/client";
import { whatsappUrl } from "./share";
import { Button, Card, buttonClass } from "./ui";

/** Shown for late rides: the national emergency number, and sending the ride to someone you trust. */
export function SafetyCard({ rideText }: { rideText: string }) {
  const { t } = useI18n();
  const m = t.move;
  return (
    <Card className="border-signal/40 p-4">
      <h2 className="text-lg font-bold">{m.lateTitle}</h2>
      <p className="mt-1 text-sm text-ink-soft">{m.lateBody}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => window.open(whatsappUrl(rideText), "_blank", "noopener,noreferrer")}>
          {m.shareRide}
        </Button>
        <a href="tel:112" className={buttonClass("danger", "md")}>
          {m.call112}
        </a>
      </div>
    </Card>
  );
}
