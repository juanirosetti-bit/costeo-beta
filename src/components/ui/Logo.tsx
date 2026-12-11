import { BRAND } from "@/lib/brand";

/** Mark: a plate (ring) with a rising line through it. */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#0B3D2E" />
      <circle cx="20" cy="21" r="11" fill="none" stroke="#3EE69A" strokeWidth="2.6" opacity=".35" />
      <path d="M10.5 26.5l6-6 4.2 3.6 8.8-10.1" fill="none" stroke="#3EE69A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24.5 13.8h5.2v5.2" fill="none" stroke="#3EE69A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className = "", dark = false }: { className?: string; dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className={`font-display text-xl font-extrabold tracking-tight ${dark ? "text-white" : "text-ink"}`}>{BRAND.name}</span>
    </span>
  );
}
