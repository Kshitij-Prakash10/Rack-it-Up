import type { SVGProps } from "react";
import type { Mode } from "@/lib/schemas";

export type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 18, className = "", children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`inline-block shrink-0 ${className}`}
      {...rest}
    >
      {children}
    </svg>
  );
}

export function MetroIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="3" width="14" height="14" rx="3.5" fill="currentColor" fillOpacity="0.12" />
      <path d="M5 10h14" />
      <path d="M12 3v7" />
      <circle cx="8.5" cy="13.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="13.5" r="1" fill="currentColor" stroke="none" />
      <path d="M8 17l-2 4M16 17l2 4M7 20h10" />
    </Icon>
  );
}

export function BusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4" y="4" width="16" height="13" rx="2.5" fill="currentColor" fillOpacity="0.12" />
      <path d="M4 11h16" />
      <path d="M9 4v7M15 4v7" />
      <circle cx="8" cy="17.5" r="1.75" fill="var(--color-card)" />
      <circle cx="16" cy="17.5" r="1.75" fill="var(--color-card)" />
      <path d="M2 8v3M22 8v3" />
    </Icon>
  );
}

export function AutoIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 14.5v-4.5c0-2.5 2-4.5 4.5-4.5h6c2.2 0 4 1.6 4.4 3.8L20 14.5H4z" fill="currentColor" fillOpacity="0.16" />
      <path d="M14 5.5v5h5.2" />
      <path d="M4 11h10" />
      <circle cx="7.5" cy="17" r="2" fill="var(--color-card)" />
      <circle cx="17" cy="17" r="2" fill="var(--color-card)" />
      <path d="M9.5 17H15" />
    </Icon>
  );
}

export function CabIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 11l1.8-4.2A2 2 0 0 1 8.6 5.5h6.8a2 2 0 0 1 1.8 1.3L19 11" fill="currentColor" fillOpacity="0.12" />
      <rect x="3.5" y="11" width="17" height="5.5" rx="2" fill="currentColor" fillOpacity="0.12" />
      <path d="M10 3.5h4" />
      <circle cx="7.5" cy="17" r="1.75" fill="var(--color-card)" />
      <circle cx="16.5" cy="17" r="1.75" fill="var(--color-card)" />
    </Icon>
  );
}

export function WalkIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="13" cy="4.5" r="1.75" fill="currentColor" fillOpacity="0.18" />
      <path d="M12.5 8.5l-1.5 5 3.5 3.5v4" />
      <path d="M11 13.5l-2.5 4.5-1.5 2" />
      <path d="M12.5 9l-3.5 1.5-1.5 2.5" />
      <path d="M13 9l2.5 2 2.5.5" />
    </Icon>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M19.5 14.2A7.5 7.5 0 0 1 9.8 4.5a7.5 7.5 0 1 0 9.7 9.7z" fill="currentColor" fillOpacity="0.16" />
    </Icon>
  );
}

export function RainIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6.5 15a3.5 3.5 0 0 1-.4-7A5 5 0 0 1 16 7.5a3.5 3.5 0 0 1 1.5 6.7" fill="currentColor" fillOpacity="0.12" />
      <path d="M8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3" />
    </Icon>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="4" fill="currentColor" fillOpacity="0.18" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
    </Icon>
  );
}

export function PinIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11z" fill="currentColor" fillOpacity="0.14" />
      <circle cx="12" cy="10" r="2.2" fill="var(--color-card)" />
    </Icon>
  );
}

export function ReceiptIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3z" fill="currentColor" fillOpacity="0.1" />
      <path d="M9 8h6M9 12h6M9 16h3.5" />
    </Icon>
  );
}

export function MicIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="9" y="3" width="6" height="10.5" rx="3" fill="currentColor" fillOpacity="0.14" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
      <path d="M12 18v3M9 21h6" />
    </Icon>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="18" cy="5.5" r="2.25" fill="currentColor" fillOpacity="0.16" />
      <circle cx="6" cy="12" r="2.25" fill="currentColor" fillOpacity="0.16" />
      <circle cx="18" cy="18.5" r="2.25" fill="currentColor" fillOpacity="0.16" />
      <path d="M8 10.9l7.9-4.3M8 13.1l7.9 4.3" />
    </Icon>
  );
}

export function SplitIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="8.5" cy="8" r="2.5" fill="currentColor" fillOpacity="0.14" />
      <circle cx="16" cy="8" r="2.5" fill="currentColor" fillOpacity="0.14" />
      <path d="M4 18.5c0-2.5 2-4.2 4.5-4.2s4.5 1.7 4.5 4.2" />
      <path d="M14.2 14.5c2.2.3 4.8 1.6 4.8 4" />
    </Icon>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.3-7.5 9.5-4.4-1.2-7.5-4.9-7.5-9.5V6L12 3z" fill="currentColor" fillOpacity="0.12" />
      <path d="M9.5 12l1.8 1.8 3.6-3.8" />
    </Icon>
  );
}

export function ModeIcon({ mode, ...props }: IconProps & { mode: Mode }) {
  switch (mode) {
    case "metro":
      return <MetroIcon {...props} />;
    case "bus":
      return <BusIcon {...props} />;
    case "auto":
      return <AutoIcon {...props} />;
    case "cab":
      return <CabIcon {...props} />;
    case "walk":
      return <WalkIcon {...props} />;
  }
}

export function HomeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 10.5L12 3.5l8.5 7v8.5a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19v-8.5z" fill="currentColor" fillOpacity="0.1" />
      <path d="M9.5 20.5v-6.5h5v6.5" />
    </Icon>
  );
}

export function PlanIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4" y="4.5" width="16" height="15.5" rx="2.5" fill="currentColor" fillOpacity="0.1" />
      <path d="M8 2.5v4M16 2.5v4M4 9.5h16" />
      <path d="M8.5 13.5h3M8.5 16.5h7" />
    </Icon>
  );
}

export function ExploreIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.1" />
      <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" fill="currentColor" fillOpacity="0.22" />
    </Icon>
  );
}

export function PassportIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="3" width="14" height="18" rx="2.5" fill="currentColor" fillOpacity="0.1" />
      <circle cx="12" cy="10.5" r="3" />
      <path d="M9 10.5h6M12 7.5c1 1 1 5 0 6M9 16.5h6" />
    </Icon>
  );
}

export function PackingIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="7" width="14" height="13.5" rx="2.5" fill="currentColor" fillOpacity="0.1" />
      <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
      <path d="M5 12h14M10 12v2.5M14 12v2.5" />
    </Icon>
  );
}

export function DashboardIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" fill="currentColor" fillOpacity="0.12" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" fill="currentColor" fillOpacity="0.12" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" fill="currentColor" fillOpacity="0.12" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" fill="currentColor" fillOpacity="0.12" />
    </Icon>
  );
}

export function AccountIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8" r="3.5" fill="currentColor" fillOpacity="0.14" />
      <path d="M5 19.5c0-3.2 3.1-5.5 7-5.5s7 2.3 7 5.5" />
    </Icon>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.14" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
    </Icon>
  );
}

export function MoreIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="6" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.6" fill="currentColor" stroke="none" />
    </Icon>
  );
}

