"use client";
import { useMemo, useState } from "react";
import { AlertTriangle, Camera, PencilLine, Search, UtensilsCrossed } from "lucide-react";
import type { BusinessData } from "@/lib/useBusinessData";
import { money, pct } from "@/lib/format";
import { CostBar, StatusPill } from "@/components/ui/Kpi";
import { incompleteRecipes } from "@/lib/incomplete";
import { actionFor } from "@/lib/margins";

type Sort = "food" | "profit" | "name";

export default function Dishes({ data, goTo }: { data: BusinessData; goTo: (tab: string) => void }) {
  const [channelId, setChannelId] = useState<string>(data.channels[0]?.id ?? "");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("profit");
  const missingPrices = data.ingredients.filter((i) => !i.purchase_price);
  const dishes = data.recipes.filter((r) => !r.is_subrecipe);
  const incomplete = useMemo(() => incompleteRecipes(data), [data]);

  const rows = useMemo(() => {
    const list = data.margins.filter((m) => m.channel_id === channelId && m.name.toLowerCase().includes(q.toLowerCase()))
      .map((m) => incomplete.has(m.recipe_id) ? { ...m, unit_cost: null as unknown as number, profit_per_unit: null, food_cost_pct: null, suggested_price: null as unknown as number, missing: true } : { ...m, missing: false });
    return list.sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name)
        : sort === "profit" ? Number(a.profit_per_unit ?? 1e12) - Number(b.profit_per_unit ?? 1e12)
          : Number(b.food_cost_pct ?? -1) - Number(a.food_cost_pct ?? -1));
  }, [data.margins, channelId, q, sort, incomplete]);

  if (!dishes.length) {
    return (
      <div className="card flex flex-col items-center gap-3 p-10 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-mint"><UtensilsCrossed className="h-6 w-6" /></span>
        <h2 className="text-xl font-extrabold">Todavía no cargaste platos</h2>
        <p className="max-w-md text-sm text-muted">Sacale una foto a tu carta y la IA arma los platos con una receta estimada. Después la corregís.</p>
        <button className="btn mt-2" onClick={() => goTo("subir")}><Camera className="h-4 w-4" />Subir foto de la carta</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {missingPrices.length > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 sm:flex-row sm:items-center">
          <AlertTriangle className="hidden h-5 w-5 shrink-0 sm:block" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Te faltan precios de {missingPrices.length} insumo{missingPrices.length > 1 ? "s" : ""}: algunos costos están incompletos.</p>
            <p className="truncate text-xs">{missingPrices.slice(0, 6).map((i) => i.name).join(", ")}{missingPrices.length > 6 ? "…" : ""}</p>
          </div>
          <div className="flex gap-2">
            <button className="btn" onClick={() => goTo("subir")}><Camera className="h-4 w-4" />Subir ticket</button>
            <button className="btn-ghost" onClick={() => goTo("insumos")}><PencilLine className="h-4 w-4" />A mano</button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="seg overflow-x-auto">
          {data.channels.map((c) => (
            <button key={c.id} data-on={c.id === channelId} onClick={() => setChannelId(c.id)} className="whitespace-nowrap">
              {c.name}{c.commission_pct > 0 && <span className="text-xs font-normal opacity-70">{pct(c.commission_pct)}</span>}
            </button>
          ))}
        </div>
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Buscar plato" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="profit">Ordenar: menos te dejan</option>
          <option value="food">Ordenar: más caros de hacer</option>
          <option value="name">Ordenar: A-Z</option>
        </select>
      </div>

      {/* Desktop table */}
      <div className="card hidden overflow-x-auto p-0 md:block">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-5 py-3 font-semibold">Plato</th>
              <th className="px-3 py-3 text-right font-semibold">Te cuesta</th>
              <th className="px-3 py-3 text-right font-semibold">Precio</th>
              <th className="px-3 py-3 text-right font-semibold">Te queda</th>
              <th className="w-48 px-3 py-3 font-semibold">Ingredientes / precio</th>
              <th className="px-3 py-3 font-semibold">Qué hacer</th>
              <th className="px-5 py-3 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.recipe_id} className="transition hover:bg-stone-50/70">
                <td className="min-w-44 px-5 py-3.5"><p className="font-semibold">{r.name}</p><p className="text-xs text-muted">{r.category || "Sin categoría"}</p></td>
                <td className="tabular px-3 text-right">{money(r.unit_cost)}</td>
                <td className="tabular px-3 text-right">{money(r.channel_price)}</td>
                <td className={`tabular px-3 text-right font-bold ${Number(r.profit_per_unit) < 0 ? "text-rose-700" : ""}`}>{money(r.profit_per_unit)}</td>
                <td className="px-3"><div className="flex items-center gap-2"><CostBar value={r.food_cost_pct == null ? null : Number(r.food_cost_pct)} target={r.target_food_cost_pct} />
                  <span className="tabular w-10 text-right text-xs font-semibold">{pct(r.food_cost_pct == null ? null : Math.round(Number(r.food_cost_pct)))}</span></div></td>
                <td className="max-w-56 px-3"><Todo r={r} data={data} /></td>
                <td className="px-5"><Status r={r} data={data} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-2 md:hidden">
        {rows.map((r) => (
          <div key={r.recipe_id} className="card p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><p className="truncate font-semibold">{r.name}</p><p className="text-xs text-muted">{r.category || "Sin categoría"}</p></div>
              <Status r={r} data={data} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
              <Cell label="Te cuesta" value={money(r.unit_cost)} />
              <Cell label="Precio" value={money(r.channel_price)} />
              <Cell label="Te queda" value={money(r.profit_per_unit)} strong bad={Number(r.profit_per_unit) < 0} />
            </div>
            <div className="mt-3 flex items-center gap-2">
              <CostBar value={r.food_cost_pct == null ? null : Number(r.food_cost_pct)} target={r.target_food_cost_pct} />
              <span className="tabular w-10 text-right text-xs font-semibold">{pct(r.food_cost_pct == null ? null : Math.round(Number(r.food_cost_pct)))}</span>
            </div>
            <div className="mt-2"><Todo r={r} data={data} long /></div>
          </div>
        ))}
      </div>

      <p className="text-xs text-muted">
        &quot;Te queda&quot; = precio menos comisión de la app, impuestos y cobro, packaging e ingredientes. No incluye sueldos ni alquiler.
        Cambiá comisiones, impuestos y packaging en Canales de venta.
      </p>
    </div>
  );
}

function Todo({ r, data, long }: { r: BusinessData["margins"][number] & { missing: boolean }; data: BusinessData; long?: boolean }) {
  if (r.missing) return <span className="text-xs text-muted">Cargá los precios que faltan</span>;
  const a = actionFor(r, data.margins, data.items, data.ingredients);
  if (!a) return <span className="text-xs text-muted">{r.channel_price == null ? "Poné el precio de venta" : "Está bien así"}</span>;
  return <p className={`text-xs font-semibold ${a.tone === "bad" ? "text-rose-700" : "text-amber-800"}`} title={a.long}>{long ? a.long : a.short}</p>;
}

function Status({ r, data }: { r: BusinessData["margins"][number] & { missing: boolean }; data: BusinessData }) {
  if (r.missing || r.channel_price == null) return <StatusPill missing={r.missing} noPrice food={null} target={30} profit={null} />;
  const a = actionFor(r, data.margins, data.items, data.ingredients);
  if (!a) return <span className="chip bg-emerald-50 text-emerald-800">Bien</span>;
  return a.tone === "bad" ? <span className="chip bg-rose-100 text-rose-800">Pierde plata</span> : <span className="chip bg-amber-100 text-amber-800">Te deja poco</span>;
}

function Cell({ label, value, strong, bad }: { label: string; value: string; strong?: boolean; bad?: boolean }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
      <p className={`tabular ${strong ? "font-extrabold" : "font-semibold"} ${bad ? "text-rose-700" : ""}`}>{value}</p>
    </div>
  );
}
