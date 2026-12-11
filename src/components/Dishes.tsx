"use client";
import { useMemo, useState } from "react";
import type { BusinessData } from "@/lib/useBusinessData";
import { money, pct } from "@/lib/format";

export default function Dishes({ data, goTo }: { data: BusinessData; goTo: (tab: string) => void }) {
  const [channelId, setChannelId] = useState<string>(data.channels[0]?.id ?? "");
  const missingPrices = data.ingredients.filter((i) => !i.purchase_price);
  const dishes = data.recipes.filter((r) => !r.is_subrecipe);

  const rows = useMemo(() => data.margins
    .filter((m) => m.channel_id === channelId)
    .sort((a, b) => (Number(b.food_cost_pct ?? 0) - Number(a.food_cost_pct ?? 0))), [data.margins, channelId]);

  if (!dishes.length) {
    return (
      <div className="card space-y-3 p-6 text-center">
        <h2 className="text-xl font-bold">Todavía no cargaste platos</h2>
        <p className="text-stone-600">Sacale una foto a tu carta y la IA arma los platos con una receta estimada. Después la corregís.</p>
        <button className="btn" onClick={() => goTo("subir")}>Subir foto de la carta</button>
      </div>
    );
  }

  const losing = rows.filter((r) => (r.profit_per_unit ?? 0) < 0).length;
  const overTarget = rows.filter((r) => r.food_cost_pct != null && r.food_cost_pct > r.target_food_cost_pct).length;

  return (
    <div className="space-y-4">
      {missingPrices.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <p className="font-semibold">Te faltan precios de {missingPrices.length} insumo{missingPrices.length > 1 ? "s" : ""}, así que algunos costos están incompletos.</p>
          <p className="mt-1 text-sm">{missingPrices.slice(0, 6).map((i) => i.name).join(", ")}{missingPrices.length > 6 ? "…" : ""}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn text-sm" onClick={() => goTo("subir")}>Subir foto de un ticket</button>
            <button className="btn-ghost text-sm" onClick={() => goTo("insumos")}>Cargarlos a mano</button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {data.channels.map((c) => (
          <button key={c.id} onClick={() => setChannelId(c.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${c.id === channelId ? "bg-stone-900 text-white" : "bg-white ring-1 ring-stone-200"}`}>
            {c.name}{c.commission_pct > 0 ? ` (${pct(c.commission_pct)})` : ""}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Platos" value={String(rows.length)} />
        <Stat label="Por encima del costo objetivo" value={String(overTarget)} warn={overTarget > 0} />
        <Stat label="Con pérdida en este canal" value={String(losing)} warn={losing > 0} />
      </div>

      <div className="space-y-2">
        {rows.map((r) => {
          const bad = (r.profit_per_unit ?? 0) < 0;
          const high = r.food_cost_pct != null && r.food_cost_pct > r.target_food_cost_pct;
          return (
            <div key={r.recipe_id} className={`card flex flex-wrap items-center gap-x-6 gap-y-2 ${bad ? "border-red-300 bg-red-50" : high ? "border-amber-300" : ""}`}>
              <div className="min-w-40 flex-1">
                <p className="font-bold">{r.name}</p>
                <p className="text-xs text-stone-500">{r.category || "Sin categoría"}</p>
              </div>
              <Cell label="Te cuesta" value={money(r.unit_cost)} />
              <Cell label="Precio" value={money(r.channel_price)} />
              <Cell label="Te queda" value={money(r.profit_per_unit)} strong className={bad ? "text-red-700" : "text-teal-800"} />
              <Cell label="Costo / precio" value={pct(r.food_cost_pct)} className={high ? "text-amber-700" : ""} />
              <Cell label="Precio sugerido" value={money(r.suggested_price)} hint={`para ${pct(r.target_food_cost_pct)} de costo`} />
            </div>
          );
        })}
      </div>
      <p className="text-xs text-stone-500">
        &quot;Te queda&quot; = precio menos comisión del canal menos costo de ingredientes. No incluye sueldos, alquiler ni packaging.
        El precio sugerido apunta a que los ingredientes sean el {pct(rows[0]?.target_food_cost_pct ?? 30)} de lo que cobrás, después de la comisión.
      </p>
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={`card ${warn ? "border-amber-300 bg-amber-50" : ""}`}>
      <p className="text-sm text-stone-500">{label}</p>
      <p className="text-2xl font-black">{value}</p>
    </div>
  );
}
function Cell({ label, value, strong, className = "", hint }: { label: string; value: string; strong?: boolean; className?: string; hint?: string }) {
  return (
    <div className="min-w-24">
      <p className="text-xs text-stone-500">{label}</p>
      <p className={`${strong ? "text-lg font-black" : "font-semibold"} ${className}`}>{value}</p>
      {hint && <p className="text-[11px] text-stone-400">{hint}</p>}
    </div>
  );
}
