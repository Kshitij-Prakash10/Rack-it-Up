export function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto max-w-5xl space-y-2 px-4 py-6 text-xs leading-relaxed text-ink-soft">
        <p>
          Routing © <a className="underline hover:text-metro" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (OSRM) · Weather:{" "}
          <a className="underline hover:text-metro" href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0) · Map tiles ©{" "}
          <a className="underline hover:text-metro" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · Fares: official tariffs where
          available, otherwise ~est.
        </p>
        <p>
          Traffic is an estimate (est. traffic), not live data. Companion profiles are demo data and fictional. SmartJourney AI suggests options — always use
          your own judgement when travelling.
        </p>
      </div>
    </footer>
  );
}
