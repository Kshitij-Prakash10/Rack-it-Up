import { Button } from "./Button";

export function ErrorState({ title = "That didn't work", message, onRetry }: { title?: string; message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-signal/30 bg-signal-soft px-4 py-3">
      <p className="font-semibold text-signal">{title}</p>
      <p className="mt-0.5 text-sm text-ink">{message}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" className="mt-2" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
