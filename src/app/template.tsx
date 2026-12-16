/** Remounts on every route change, so each page fades and rises in (CSS only; off with reduced motion). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="sj-page">{children}</div>;
}
