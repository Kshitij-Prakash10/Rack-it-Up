"use client";

import { useI18n } from "@/i18n/client";
import { Button } from "./Button";

export function ErrorState({ title, message, onRetry }: { title?: string; message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <div role="alert" className="rounded-2xl border border-signal/30 bg-signal-soft px-4 py-3">
      <p className="font-semibold text-signal">{title ?? t.common.failed}</p>
      <p className="mt-0.5 text-sm text-ink">{t.ui.apiErrors[message] ?? message}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" className="mt-2" onClick={onRetry}>
          {t.common.tryAgain}
        </Button>
      ) : null}
    </div>
  );
}
