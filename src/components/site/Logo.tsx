export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" fill="#1e1537" />
      <path d="M14 44 C 24 44, 24 20, 34 20 S 44 44, 50 44" fill="none" stroke="#6b2fa0" strokeWidth="6" strokeLinecap="round" />
      <path d="M14 44 C 24 44, 24 20, 34 20 S 44 44, 50 44" fill="none" stroke="#ffc93c" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 6" />
      <circle cx="14" cy="44" r="6" fill="#ffc93c" />
      <circle cx="34" cy="20" r="5" fill="#fff" />
      <circle cx="50" cy="44" r="6" fill="#1e8a4c" />
    </svg>
  );
}
