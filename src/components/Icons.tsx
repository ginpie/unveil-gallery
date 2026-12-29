import type { SVGProps } from "react";

type IconProps = { size?: number; className?: string };

function Svg({
  size = 20,
  children,
  ...rest
}: IconProps & SVGProps<SVGSVGElement> & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14.5 5.5 8 12l6.5 6.5" />
    </Svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
    </Svg>
  );
}

export function PlayIcon({ size = 18, className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={className}>
      <path d="M8.4 5.2v13.6L19.1 12 8.4 5.2Z" fill="currentColor" />
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="5.2" y="10.6" width="13.6" height="9.6" rx="2.4" />
      <path d="M8.5 10.6V8a3.5 3.5 0 0 1 7 0v2.6M12 14.5v2.1" />
    </Svg>
  );
}

export function KeyIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="7.4" r="3.3" />
      <path d="M12 10.7V21M12 15.1h3.4M12 18.1h2.6" />
    </Svg>
  );
}

export function BookIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.8 5.8c2.6-1.1 4.9-1 7.2.6 2.3-1.6 4.6-1.7 7.2-.6v12.7c-2.6-1-4.9-1-7.2.6-2.3-1.6-4.6-1.7-7.2-.6V5.8Z" />
      <path d="M12 6.4v12.7M8 9.4c.8-.1 1.5 0 2.2.3M8 12.6c.8-.1 1.5 0 2.2.3M13.8 9.7c.7-.3 1.4-.4 2.2-.3M13.8 12.9c.7-.3 1.4-.4 2.2-.3" />
    </Svg>
  );
}

export function SoundOnIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.2 9.2h3.4l4.3-3.4v12.4l-4.3-3.4H4.2V9.2Z" />
      <path d="M15.2 9.1a4.3 4.3 0 0 1 0 5.8M17.9 6.7a7.6 7.6 0 0 1 0 10.6" />
    </Svg>
  );
}

export function SoundOffIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.2 9.2h3.4l4.3-3.4v12.4l-4.3-3.4H4.2V9.2Z" />
      <path d="m16 9.5 4.5 5M20.5 9.5l-4.5 5" />
    </Svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Svg>
  );
}

export function RestoreIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 12a7 7 0 1 0 2.1-5M5 4.8V9h4.2" />
    </Svg>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 4v10.5M7.6 10.4 12 14.8l4.4-4.4M5 19.4h14" />
    </Svg>
  );
}

export function PictureIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3.8" y="5" width="16.4" height="14" rx="2.6" />
      <circle cx="9" cy="10" r="1.4" />
      <path d="m5.5 17 4.2-4.4 3 3 2.2-2.2 3.5 3.6" />
    </Svg>
  );
}

export function GridIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4.2" y="4.2" width="6.2" height="6.2" rx="1.2" />
      <rect x="13.6" y="4.2" width="6.2" height="6.2" rx="1.2" />
      <rect x="4.2" y="13.6" width="6.2" height="6.2" rx="1.2" />
      <rect x="13.6" y="13.6" width="6.2" height="6.2" rx="1.2" />
    </Svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m5.2 12.4 4.4 4.4 9.2-9.6" />
    </Svg>
  );
}

export function GearIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.7v2.1M12 18.2v2.1M3.7 12h2.1M18.2 12h2.1M6.1 6.1l1.5 1.5M16.4 16.4l1.5 1.5M17.9 6.1l-1.5 1.5M7.6 16.4l-1.5 1.5" />
    </Svg>
  );
}

export function SparkIcon({ size = 16, className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={className}>
      <path
        d="M12 1.8c.5 6.2 3.9 9.7 10.2 10.2-6.3.5-9.7 4-10.2 10.2C11.5 16 8.1 12.5 1.8 12 8.1 11.5 11.5 8 12 1.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CloseCircleIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </Svg>
  );
}
