"use client";
import { useState } from "react";
import { ArrowRight } from "lucide-react";

const ars = (n: number) => (n < 0 ? "-$" : "$") + Math.round(Math.abs(n)).toLocaleString("es-AR");

type Base = { orders: number; appShare: number; priceSalon: number; priceApp: number; cost: number; fee: number; tax: number; pack: number; promoShare: number; promoOff: number };
type Changes = { up: number; promoTo: number; costCut: number; lost: number };

const BASE: Base = { orders: 1200, appShare: 50, priceSalon: 12900, priceApp: 14900, cost: 5200, fee: 30, tax: 5, pack: 650, promoShare: 40, promoOff: 20 };
const CHANGES: Changes = { up: 8, promoTo: 20, costCut: 5, lost: 3 };

/** Lo que queda en el mes con estos números. `lost`: % de pedidos de apps que se pierden por la suba. */
function monthly(b: Base, c: Changes) {
  const cost = b.cost * (1 - c.costCut / 100);
  const app = b.priceApp * (1 + c.up / 100);
  const keep = 1 - b.fee / 100 - b.tax / 100;
  const appFull = app * keep - cost - b.pack;
  const appPromo = app * (1 - b.promoOff / 100) * keep - cost - b.pack;
  const promo = Math.min(c.promoTo, b.promoShare) / 100;
  const appOrders = ((b.orders * b.appShare) / 100) * (1 - c.lost / 100);
  const salon = ((b.orders * (100 - b.appShare)) / 100) * (b.priceSalon * (1 - b.tax / 100) - cost);
  return salon + appOrders * (promo * appPromo + (1 - promo) * appFull);
}

export function ProfitChart() {
  const [b, setB] = useState(BASE);
  const [c, setC] = useState(CHANGES);
  const [mine, setMine] = useState(false);
  const none: Changes = { up: 0, promoTo: b.promoShare, costCut: 0, lost: 0 };
  const today = monthly(b, none);
  const s1 = monthly(b, { ...none, up: c.up, lost: c.lost });
  const s2 = monthly(b, { ...none, up: c.up, lost: c.lost, promoTo: c.promoTo });
  const after = monthly(b, c);
  const steps = [
    { l: `Subir ${c.up}% solo en las apps${c.lost ? ` (perdiendo ${c.lost}% de esos pedidos)` : ""}`, v: s1 - today, cls: "bg-mint" },
    { l: `Promo en ${Math.min(c.promoTo, b.promoShare)}% de los pedidos en vez de ${b.promoShare}%`, v: s2 - s1, cls: "bg-emerald-300" },
    { l: `Bajar ${c.costCut}% el costo (porción o insumo)`, v: after - s2, cls: "bg-teal-200" },
  ];
  const max = Math.max(1, today, after);
  const w = (v: number) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;

  const num = (k: keyof Base, label: string, suffix = "") => (
    <label className="block">
      <span className="label">{label}{suffix && <span className="normal-case"> {suffix}</span>}</span>
      <input className="input tabular font-semibold" type="number" min={0} inputMode="numeric" value={b[k]}
        onChange={(e) => setB({ ...b, [k]: Math.max(0, Number(e.target.value) || 0) })} />
    </label>
  );
  const slider = (k: keyof Changes, label: string, min: number, max: number, fmt: (v: number) => string) => (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm"><span className="font-semibold">{label}</span><span className="tabular font-bold text-brand">{fmt(c[k])}</span></span>
      <input type="range" min={min} max={max} step={1} value={c[k]} onChange={(e) => setC({ ...c, [k]: Number(e.target.value) })}
        className="mt-2 w-full accent-[#0E9F6E]" />
    </label>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
      <div className="card space-y-5 p-5 md:p-6">
        <div>
          <p className="text-sm font-extrabold">1. {mine ? "Tu local, en promedio" : "Ejemplo: hamburguesería con delivery"}</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {num("orders", "Pedidos por mes")}
            {mine ? num("appShare", "Por apps", "%") : (
              <div className="rounded-xl bg-canvas p-3 text-xs leading-relaxed text-muted">
                Mitad por apps. Hamburguesa a {ars(b.priceSalon)} en salón y {ars(b.priceApp)} en la app, {ars(b.cost)} de ingredientes, {b.fee}% de comisión, promo del {b.promoOff}% en {b.promoShare}% de los pedidos.
              </div>
            )}
            {mine && <>
              {num("priceSalon", "Precio en salón $")}
              {num("priceApp", "Precio en la app $")}
              {num("cost", "Ingredientes $")}
              {num("fee", "Comisión app", "%")}
              {num("pack", "Packaging $")}
              {num("tax", "Impuestos y cobro", "%")}
              {num("promoShare", "Pedidos con promo", "%")}
              {num("promoOff", "Descuento promo", "%")}
            </>}
          </div>
          <button type="button" onClick={() => { if (mine) setB(BASE); setMine(!mine); }} className="mt-3 text-sm font-semibold text-brand hover:underline">
            {mine ? "Volver al ejemplo" : "Cambiar por mis números"}
          </button>
        </div>
        <div className="space-y-4 border-t border-line pt-5">
          <p className="text-sm font-extrabold">2. Los cambios que podés probar</p>
          {slider("up", "Subir el precio solo en las apps", 0, 20, (v) => `+${v}%`)}
          {slider("promoTo", "Pedidos con promo después", 0, b.promoShare, (v) => `${v}%`)}
          {slider("costCut", "Bajar el costo del plato", 0, 15, (v) => `-${v}%`)}
          {slider("lost", "Pedidos en apps que perdés por subir", 0, 20, (v) => `-${v}%`)}
        </div>
      </div>

      <div className="flex flex-col rounded-3xl bg-forest p-5 text-white md:p-7">
        <p className="text-sm font-bold text-mint">Lo que te queda por mes después de ingredientes, comisión, promo, packaging e impuestos (antes de sueldos y alquiler)</p>
        <div className="mt-6 space-y-6">
          <div>
            <div className="flex items-baseline justify-between"><span className="font-semibold text-white/80">Hoy</span><span className={`tabular font-display text-2xl font-extrabold ${today < 0 ? "text-rose-300" : ""}`}>{ars(today)}</span></div>
            <div className="mt-2 h-10 rounded-xl bg-white/10"><div className="h-10 rounded-xl bg-white/40" style={{ width: w(today) }} /></div>
          </div>
          <div>
            <div className="flex items-baseline justify-between"><span className="font-semibold text-white/80">Con los cambios</span><span className="tabular font-display text-2xl font-extrabold text-mint">{ars(after)}</span></div>
            <div className="mt-2 flex h-10 overflow-hidden rounded-xl bg-white/10">
              <div className="h-10 bg-white/40" style={{ width: w(today) }} />
              {steps.map((s) => <div key={s.l} className={`h-10 ${s.cls}`} style={{ width: w(Math.max(0, s.v)) }} />)}
            </div>
          </div>
        </div>
        <div className="mt-6 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
          <p className="flex items-baseline justify-between gap-2"><span className="text-sm font-semibold">Diferencia por mes</span><span className="tabular font-display text-3xl font-extrabold text-mint">{after - today >= 0 ? "+" : ""}{ars(after - today)}</span></p>
          <ul className="mt-3 space-y-1.5 text-sm text-white/80">
            {steps.map((s) => (
              <li key={s.l} className="flex items-center justify-between gap-3">
                <span className="inline-flex min-w-0 items-center gap-2"><span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${s.cls}`} />{s.l}</span>
                <span className="tabular shrink-0 font-semibold">{s.v >= 0 ? "+" : ""}{ars(s.v)}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-white/60">
          Ejemplo con los números que cargues. No es una promesa de resultado. Supone que la promo la pagás vos y que, por la suba, perdés el porcentaje de pedidos en apps que elijas arriba. Adentro de la app esta cuenta se hace plato por plato y canal por canal.
        </p>
        <a href="#probar" className="btn-mint mt-5 w-full py-3">Ver esta cuenta con mi carta <ArrowRight className="h-4 w-4" /></a>
      </div>
    </div>
  );
}
