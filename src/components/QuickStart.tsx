"use client";
import { useMemo, useState } from "react";
import { ArrowRight, Camera, Check, Plus, ReceiptText, X } from "lucide-react";
import { supabase, type Unit } from "@/lib/supabase";
import type { BusinessData } from "@/lib/useBusinessData";
import { errMsg, money } from "@/lib/format";
import { channelExtras } from "@/lib/margins";

type Line = { name: string; unit: Unit; qty: string; price: string };
type Template = { label: string; dish: string; lines: [string, Unit, number][] };

/** Recetas típicas por rubro: el dueño solo corrige gramos y pone precios. */
const TEMPLATES: Template[] = [
  { label: "Hamburguesas", dish: "Hamburguesa doble con papas", lines: [["Carne picada", "g", 220], ["Queso cheddar", "g", 40], ["Pan de hamburguesa", "u", 1], ["Papas fritas", "g", 180]] },
  { label: "Pizzas", dish: "Pizza muzzarella grande", lines: [["Harina", "g", 300], ["Muzzarella", "g", 400], ["Salsa de tomate", "g", 150], ["Aceitunas", "g", 20]] },
  { label: "Empanadas", dish: "Docena de empanadas de carne", lines: [["Tapas de empanada", "u", 12], ["Carne picada", "g", 600], ["Cebolla", "g", 400], ["Huevo", "u", 2]] },
  { label: "Sushi", dish: "Combinado 15 piezas", lines: [["Salmón", "g", 150], ["Arroz para sushi", "g", 250], ["Alga nori", "u", 2], ["Queso crema", "g", 40]] },
  { label: "Otro", dish: "", lines: [["", "g", 0]] },
];

const fromTemplate = (t: Template): Line[] => t.lines.map(([name, unit, qty]) => ({ name, unit, qty: qty ? String(qty) : "", price: "" }));
const perUnit = (l: Line) => (l.unit === "u" ? Number(l.price) || 0 : (Number(l.price) || 0) / 1000);

export default function QuickStart({ businessId, data, reload, goTo }: {
  businessId: string; data: BusinessData; reload: () => Promise<void>; goTo: (t: string) => void;
}) {
  const [tpl, setTpl] = useState(0);
  const [dish, setDish] = useState(TEMPLATES[0].dish);
  const [lines, setLines] = useState<Line[]>(() => fromTemplate(TEMPLATES[0]));
  const [salon, setSalon] = useState("");
  const [app, setApp] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const appChannel = data.channels.find((c) => /pedidos/i.test(c.name)) ?? data.channels.find((c) => c.commission_pct > 0);
  const ex = appChannel ? channelExtras(appChannel) : { fees_pct: 5, packaging_cost: 0 };

  const calc = useMemo(() => {
    const cost = lines.reduce((s, l) => s + perUnit(l) * (Number(l.qty) || 0), 0);
    const price = Number(app) || Number(salon) || 0;
    const commission = appChannel ? (price * appChannel.commission_pct) / 100 : 0;
    const fees = (price * ex.fees_pct) / 100;
    const left = price - commission - fees - ex.packaging_cost - cost;
    const ready = price > 0 && lines.some((l) => l.name.trim() && Number(l.qty) > 0 && Number(l.price) > 0);
    return { cost, price, commission, fees, left, ready };
  }, [lines, app, salon, appChannel, ex.fees_pct, ex.packaging_cost]);

  const pickTemplate = (i: number) => { setTpl(i); setDish(TEMPLATES[i].dish); setLines(fromTemplate(TEMPLATES[i])); };
  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  async function save() {
    setBusy(true); setErr(null);
    const sb = supabase();
    try {
      const valid = lines.filter((l) => l.name.trim() && Number(l.qty) > 0);
      if (!dish.trim()) throw new Error("Ponele un nombre al plato.");
      if (!valid.length) throw new Error("Agregá al menos un ingrediente con su cantidad.");
      const salonPrice = Number(salon) || Number(app);
      if (!(salonPrice > 0)) throw new Error("Poné a cuánto lo vendés.");

      // Insumos: reusar los que ya existen por nombre, crear el resto
      const ids: string[] = [];
      for (const l of valid) {
        const purchase_qty = l.unit === "u" ? 1 : 1000;
        const purchase_price = Number(l.price) || 0;
        const found = data.ingredients.find((i) => i.name.toLowerCase() === l.name.trim().toLowerCase());
        if (found) {
          if (purchase_price > 0) {
            const { error } = await sb.from("ingredients").update({ purchase_qty, purchase_price }).eq("id", found.id);
            if (error) throw error;
          }
          ids.push(found.id);
        } else {
          const { data: ing, error } = await sb.from("ingredients").insert({
            business_id: businessId, name: l.name.trim(), base_unit: l.unit, purchase_qty, purchase_price,
          }).select("id").single();
          if (error) throw error;
          ids.push(ing.id);
        }
      }
      const { data: rec, error: rErr } = await sb.from("recipes").insert({
        business_id: businessId, name: dish.trim(), sale_price: salonPrice, yield_qty: 1, yield_unit: "u", category: TEMPLATES[tpl].label === "Otro" ? null : TEMPLATES[tpl].label,
      }).select("id").single();
      if (rErr) throw rErr;
      const { error: iErr } = await sb.from("recipe_items").insert(valid.map((l, k) => ({ recipe_id: rec.id, ingredient_id: ids[k], qty: Number(l.qty) })));
      if (iErr) throw iErr;
      // Si en la app cobra distinto que en el salón, lo guardamos como recargo del canal
      const appPrice = Number(app);
      if (appChannel && appPrice > 0 && Number(salon) > 0 && Math.abs(appPrice / Number(salon) - 1) > 0.005 && !appChannel.price_markup_pct) {
        await sb.from("channels").update({ price_markup_pct: Math.round((appPrice / Number(salon) - 1) * 10000) / 100 }).eq("id", appChannel.id);
      }
      await reload();
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  }

  const channelName = appChannel?.name ?? "la app";
  return (
    <div className="grid gap-5 lg:grid-cols-[1.25fr_.75fr]">
      <div className="card space-y-5 p-5 md:p-6">
        <div>
          <span className="chip bg-mint/20 text-forest">Tu primer número, en 2 minutos</span>
          <h2 className="mt-3 text-xl font-extrabold md:text-2xl">¿Cuánto te queda por tu plato más vendido en {channelName}?</h2>
          <p className="mt-1 text-sm text-muted">Elegí tu rubro: te cargamos una receta típica con los gramos. Vos corregís lo que no coincide y ponés el precio de cada cosa.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t, i) => (
            <button key={t.label} onClick={() => pickTemplate(i)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${i === tpl ? "bg-forest text-white" : "bg-white text-ink ring-1 ring-line hover:ring-stone-300"}`}>{t.label}</button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_140px_140px]">
          <div><label className="label">Plato</label><input className="input" placeholder="Ej: Doble cheddar" value={dish} onChange={(e) => setDish(e.target.value)} /></div>
          <div><label className="label">Precio en salón $</label><input className="input" type="number" min={0} inputMode="numeric" value={salon} onChange={(e) => setSalon(e.target.value)} /></div>
          <div><label className="label">En {channelName} $</label><input className="input" type="number" min={0} inputMode="numeric" placeholder={salon || ""} value={app} onChange={(e) => setApp(e.target.value)} /></div>
        </div>

        <div>
          <div className="mb-1.5 hidden grid-cols-[1fr_96px_150px_36px] gap-2 text-xs font-semibold uppercase tracking-wide text-muted sm:grid">
            <span>Lleva</span><span>Cantidad</span><span>Lo pagás</span><span />
          </div>
          <div className="space-y-2">
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-[1fr_96px] gap-2 rounded-xl border border-line p-2 sm:grid-cols-[1fr_96px_150px_36px] sm:border-0 sm:p-0">
                <input className="input" placeholder="Ingrediente" value={l.name} onChange={(e) => setLine(i, { name: e.target.value })} aria-label="Ingrediente" />
                <div className="relative">
                  <input className="input pr-9" type="number" min={0} step="any" value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} aria-label="Cantidad" />
                  <button type="button" onClick={() => setLine(i, { unit: l.unit === "u" ? "g" : "u" })} title="Cambiar unidad"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md bg-stone-100 px-1.5 py-0.5 text-xs font-semibold text-muted">{l.unit === "u" ? "u" : "g"}</button>
                </div>
                <div className="relative col-span-1">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">$</span>
                  <input className="input pl-6 pr-16" type="number" min={0} step="any" inputMode="numeric" value={l.price} onChange={(e) => setLine(i, { price: e.target.value })} aria-label="Precio" />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">{l.unit === "u" ? "c/u" : "el kilo"}</span>
                </div>
                <button className="btn-icon justify-self-end" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} aria-label="Quitar"><X className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <button className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand" onClick={() => setLines((ls) => [...ls, { name: "", unit: "g", qty: "", price: "" }])}>
            <Plus className="h-4 w-4" />Agregar ingrediente
          </button>
          <p className="mt-2 text-xs text-muted">Alcanza con lo que más pesa (carne, queso, masa). Lo chico lo sumás después.</p>
        </div>
        {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{err}</p>}
      </div>

      <div className="space-y-4">
        <div className={`card p-5 md:p-6 ${!calc.ready ? "" : calc.left < 0 ? "border-rose-200 bg-rose-50" : calc.left < calc.price * 0.12 ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}>
          <p className="text-sm font-semibold text-stone-700">{calc.ready && calc.left < 0 ? `Hoy perdés por pedido en ${channelName}` : `Hoy te quedan por pedido en ${channelName}`}</p>
          <p className={`tabular mt-1 font-display text-4xl font-extrabold ${!calc.ready ? "text-stone-300" : calc.left < 0 ? "text-rose-700" : "text-forest"}`}>{calc.ready ? money(Math.abs(calc.left)) : "$ —"}</p>
          <dl className="mt-4 space-y-1.5 text-sm">
            {[
              ["Precio", calc.price],
              [`Comisión ${channelName} (${appChannel?.commission_pct ?? 0}%)`, -calc.commission],
              [`Impuestos y cobro (${ex.fees_pct}%)`, -calc.fees],
              ["Packaging", -ex.packaging_cost],
              ["Ingredientes", -calc.cost],
            ].map(([l, v]) => (
              <div key={l as string} className="flex justify-between gap-2"><dt className="text-muted">{l}</dt><dd className="tabular font-semibold">{money(v as number)}</dd></div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted">Comisión, impuestos y packaging los cambiás en Canales de venta.</p>
          <button className="btn mt-4 w-full py-3" disabled={busy || !calc.ready} onClick={save}>
            {busy ? "Guardando…" : <><Check className="h-4 w-4" />Guardar y ver mi resumen</>}
          </button>
        </div>
        <div className="card p-5">
          <p className="font-semibold">¿Preferís no tipear?</p>
          <p className="mt-1 text-sm text-muted">Sacale una foto a tu carta, al ticket del proveedor o a la lista de precios que te manda por WhatsApp. La leemos nosotros.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => goTo("subir")}><Camera className="h-4 w-4" />Foto de la carta</button>
            <button className="btn-ghost" onClick={() => goTo("subir")}><ReceiptText className="h-4 w-4" />Ticket o lista<ArrowRight className="h-4 w-4" /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
