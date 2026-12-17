import { CountUp } from "../motion/CountUp";

const TONES = ["text-metro", "text-leaf", "text-bus", "text-ink"];

/** Four headline numbers, counted from the data the app ships with. The last one is our commission, in rupees. */
export function Stats({ title, labels, values }: { title: string; labels: readonly string[]; values: readonly number[] }) {
  return (
    <section aria-label={title} className="sj-reveal">
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {values.map((v, i) => (
          <li key={labels[i]} className="rounded-[22px] border border-line bg-card p-5">
            <CountUp to={v} prefix={i === values.length - 1 ? "₹" : ""} className={`font-display text-4xl font-extrabold leading-none sm:text-5xl ${TONES[i % TONES.length]}`} />
            <p className="mt-2 text-sm font-semibold text-ink-soft">{labels[i]}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
