import type { LucideIcon } from "lucide-react";

export function Kpi({ icon: Icon, label, value, hint, tone = "default", children }: {
  icon: LucideIcon; label: string; value: string; hint?: React.ReactNode; tone?: "default" | "good" | "warn" | "bad"; children?: React.ReactNode;
}) {
  const toneCls = { default: "bg-stone-100 text-ink", good: "bg-emerald-50 text-brand", warn: "bg-amber-50 text-amber-600", bad: "bg-rose-50 text-rose-600" }[tone];
  return (
    <div className="card flex flex-col gap-3 p-4 md:p-5">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase leading-tight tracking-wide text-muted md:text-xs">{label}</p>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${toneCls}`}><Icon className="h-4 w-4" /></span>
      </div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="tabular font-display text-2xl font-extrabold leading-none md:text-3xl">{value}</p>
          {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
        </div>
        <div className="hidden sm:block">{children}</div>
      </div>
    </div>
  );
}

/** Small ring that fills to `value` (0–100) with a tick at `target`. */
export function Ring({ value, target }: { value: number; target: number }) {
  const r = 18, c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  const color = value <= target ? "#0E9F6E" : value <= target + 8 ? "#F59E0B" : "#E11D48";
  const ang = (target / 100) * 2 * Math.PI - Math.PI / 2;
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-0">
      <circle cx="24" cy="24" r={r} fill="none" stroke="#EEF0EC" strokeWidth="6" />
      <circle cx="24" cy="24" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
        strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 24 24)" />
      <line x1={24 + Math.cos(ang) * 13} y1={24 + Math.sin(ang) * 13} x2={24 + Math.cos(ang) * 23} y2={24 + Math.sin(ang) * 23} stroke="#0E1A15" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Horizontal food-cost bar with a target marker. Scale: 0–60%. */
export function CostBar({ value, target }: { value: number | null; target: number }) {
  const max = 60;
  const v = value ?? 0;
  const color = value == null ? "bg-stone-300" : v <= target ? "bg-brand" : v <= target + 8 ? "bg-amber-400" : "bg-rose-500";
  return (
    <div className="relative h-2 w-full rounded-full bg-stone-100">
      <div className={`h-2 rounded-full ${color}`} style={{ width: `${Math.min(100, (v / max) * 100)}%` }} />
      <div className="absolute -top-1 h-4 w-0.5 rounded bg-ink/50" style={{ left: `${(target / max) * 100}%` }} title={`Objetivo ${target}%`} />
    </div>
  );
}

export function StatusPill({ food, target, profit, missing, noPrice }: { food: number | null; target: number; profit: number | null; missing?: boolean; noPrice?: boolean }) {
  if (missing) return <span className="chip bg-amber-50 text-amber-800">Faltan precios</span>;
  if (food == null || noPrice) return <span className="chip bg-stone-100 text-muted">Sin precio de venta</span>;
  if ((profit ?? 0) < 0) return <span className="chip bg-rose-100 text-rose-800">Pierde plata</span>;
  if (food > target + 8) return <span className="chip bg-rose-50 text-rose-700">Muy caro de hacer</span>;
  if (food > target) return <span className="chip bg-amber-100 text-amber-800">Arriba del objetivo</span>;
  return <span className="chip bg-emerald-50 text-emerald-800">Bien</span>;
}
