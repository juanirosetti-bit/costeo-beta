"use client";
import { useMemo, useState } from "react";
import {
  AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Bike, Camera, CheckCircle2, Circle, Coins, Flame, Gauge, PackageSearch, ReceiptText, Trophy,
} from "lucide-react";
import type { BusinessData } from "@/lib/useBusinessData";
import { money, pct } from "@/lib/format";
import { CostBar, Kpi, Ring } from "@/components/ui/Kpi";
import { incompleteRecipes } from "@/lib/incomplete";

const unitCost = (i: { purchase_price: number; purchase_qty: number; waste_pct: number }) =>
  i.purchase_qty > 0 ? i.purchase_price / i.purchase_qty / Math.max(0.05, 1 - (i.waste_pct || 0) / 100) : 0;

export default function Overview({ data, goTo }: { data: BusinessData; goTo: (t: string) => void }) {
  const [channelId, setChannelId] = useState(data.channels[0]?.id ?? "");
  const [now] = useState(() => Date.now());
  const dishes = data.recipes.filter((r) => !r.is_subrecipe);

  const m = useMemo(() => {
    const incomplete = incompleteRecipes(data);
    const ok = data.margins.filter((x) => !incomplete.has(x.recipe_id));
    const rows = ok.filter((x) => x.channel_id === channelId);
    const priced = rows.filter((r) => r.food_cost_pct != null);
    const target = rows[0]?.target_food_cost_pct ?? 30;
    const avgFood = priced.length ? priced.reduce((s, r) => s + Number(r.food_cost_pct), 0) / priced.length : null;
    const avgProfit = priced.length ? priced.reduce((s, r) => s + Number(r.profit_per_unit ?? 0), 0) / priced.length : null;
    const red = priced.filter((r) => Number(r.food_cost_pct) > r.target_food_cost_pct || Number(r.profit_per_unit) < 0);
    const ranked = [...priced].sort((a, b) => Number(b.profit_per_unit) - Number(a.profit_per_unit));

    // Alerts across every channel
    const alerts = ok
      .filter((r) => r.food_cost_pct != null && (Number(r.profit_per_unit) < 0 || Number(r.food_cost_pct) > r.target_food_cost_pct + 8))
      .sort((a, b) => Number(a.profit_per_unit) - Number(b.profit_per_unit)).slice(0, 6);

    // Price moves: last vs previous purchase per ingredient
    const byIng = new Map<string, { price: number; at: string }[]>();
    for (const h of data.history) {
      if (!h.purchase_qty) continue;
      const arr = byIng.get(h.ingredient_id) ?? [];
      arr.push({ price: h.purchase_price / h.purchase_qty, at: h.created_at });
      byIng.set(h.ingredient_id, arr);
    }
    const usedIn = (ingId: string) => new Set(data.items.filter((it) => it.ingredient_id === ingId).map((it) => it.recipe_id)).size;
    const moves = [...byIng.entries()].flatMap(([id, arr]) => {
      if (arr.length < 2) return [];
      const a = arr[arr.length - 2].price, b = arr[arr.length - 1].price;
      if (!a || Math.abs(b / a - 1) < 0.005) return [];
      const ing = data.ingredients.find((i) => i.id === id);
      return ing ? [{ id, name: ing.name, change: (b / a - 1) * 100, at: arr[arr.length - 1].at, dishes: usedIn(id) }] : [];
    }).sort((x, y) => Math.abs(y.change) - Math.abs(x.change)).slice(0, 5);

    // Ingredients that weigh the most across the menu (direct items)
    const weight = new Map<string, number>();
    for (const it of data.items) {
      if (!it.ingredient_id || !dishes.some((d) => d.id === it.recipe_id)) continue;
      const ing = data.ingredients.find((i) => i.id === it.ingredient_id);
      if (!ing) continue;
      weight.set(ing.id, (weight.get(ing.id) ?? 0) + unitCost(ing) * it.qty);
    }
    const totalW = [...weight.values()].reduce((s, v) => s + v, 0);
    const heavy = [...weight.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([id, v]) => ({ name: data.ingredients.find((i) => i.id === id)!.name, share: totalW ? (v / totalW) * 100 : 0 }));

    // Channel comparison: avg profit per dish
    const perChannel = data.channels.map((c) => {
      const rs = ok.filter((x) => x.channel_id === c.id && x.food_cost_pct != null);
      return { id: c.id, name: c.name, commission: c.commission_pct, profit: rs.length ? rs.reduce((s, r) => s + Number(r.profit_per_unit ?? 0), 0) / rs.length : 0 };
    });
    const maxProfit = Math.max(1, ...perChannel.map((c) => Math.abs(c.profit)));

    const fresh = data.ingredients.filter((i) => i.purchase_price > 0 && now - new Date(i.price_updated_at).getTime() < 30 * 864e5).length;
    const missing = data.ingredients.filter((i) => !i.purchase_price).length;

    return { incompleteCount: dishes.filter((d) => incomplete.has(d.id)).length, rows, priced, target, avgFood, avgProfit, red, ranked, alerts, moves, heavy, perChannel, maxProfit, fresh, missing };
  }, [data, channelId, dishes, now]);

  if (!dishes.length) return <Onboarding hasIngredients={data.ingredients.length > 0} goTo={goTo} />;

  const channelName = data.channels.find((c) => c.id === channelId)?.name ?? "";
  const foodTone = m.avgFood == null ? "default" : m.avgFood <= m.target ? "good" : m.avgFood <= m.target + 8 ? "warn" : "bad";

  return (
    <div className="space-y-6">
      <div className="-mx-4 flex items-center gap-2 no-scrollbar overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        <span className="mr-1 hidden text-sm text-muted md:inline">Ver números de</span>
        {data.channels.map((c) => (
          <button key={c.id} onClick={() => setChannelId(c.id)}
            className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${c.id === channelId ? "bg-forest text-white" : "bg-white text-ink ring-1 ring-line hover:ring-stone-300"}`}>
            {c.name}
          </button>
        ))}
      </div>

      {m.incompleteCount > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 sm:flex-row sm:items-center">
          <AlertTriangle className="hidden h-5 w-5 shrink-0 sm:block" />
          <p className="min-w-0 flex-1 text-sm"><span className="font-semibold">{m.incompleteCount} plato{m.incompleteCount > 1 ? "s" : ""} todavía no tienen costo</span> porque faltan precios de insumos. Subí un ticket o cargalos a mano y aparecen acá.</p>
          <div className="flex gap-2">
            <button className="btn" onClick={() => goTo("subir")}><Camera className="h-4 w-4" />Subir ticket</button>
            <button className="btn-ghost" onClick={() => goTo("insumos")}>Cargar a mano</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <Kpi icon={Gauge} label="Food cost promedio" value={pct(m.avgFood == null ? null : Math.round(m.avgFood))} tone={foodTone}
          hint={<>Tu objetivo: {pct(m.target)}</>}>
          {m.avgFood != null && <Ring value={m.avgFood} target={m.target} />}
        </Kpi>
        <Kpi icon={Flame} label="Platos en rojo" value={String(m.red.length)} tone={m.red.length ? "bad" : "good"}
          hint={`de ${m.priced.length} con precio en ${channelName}`} />
        <Kpi icon={Coins} label="Te queda por plato" value={money(m.avgProfit)} tone="default" hint={`promedio en ${channelName}`} />
        <Kpi icon={ReceiptText} label="Precios al día" value={`${m.fresh}/${data.ingredients.length}`} tone={m.missing ? "warn" : "good"}
          hint={m.missing ? `${m.missing} insumos sin precio` : "actualizados este mes"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="card min-w-0 lg:col-span-3">
          <Head icon={AlertTriangle} title="Para mirar hoy" action={m.alerts.length ? { label: "Ver platos", onClick: () => goTo("platos") } : undefined} />
          {m.alerts.length === 0 ? (
            <Empty icon={CheckCircle2} text="Ningún plato está perdiendo plata ni muy por arriba de tu objetivo." />
          ) : (
            <ul className="divide-y divide-line">
              {m.alerts.map((a) => {
                const losing = Number(a.profit_per_unit) < 0;
                return (
                  <li key={a.recipe_id + a.channel_id} className="flex items-center gap-3 py-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${losing ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-600"}`}>
                      {losing ? <ArrowDownRight className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{a.name} <span className="font-normal text-muted">· {a.channel}</span></p>
                      <p className="text-xs text-muted">
                        {losing ? `Perdés ${money(Math.abs(Number(a.profit_per_unit)))} por plato` : `Los ingredientes son el ${pct(Math.round(Number(a.food_cost_pct)))} del precio`}
                      </p>
                      <p className="text-xs font-semibold text-brand sm:hidden">Precio sugerido: {money(a.suggested_price)}</p>
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="text-[11px] uppercase tracking-wide text-muted">Precio sugerido</p>
                      <p className="tabular text-sm font-bold text-brand">{money(a.suggested_price)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card min-w-0 lg:col-span-2">
          <Head icon={ArrowUpRight} title="Subas recientes" action={{ label: "Subir ticket", onClick: () => goTo("subir") }} />
          {m.moves.length === 0 ? (
            <Empty icon={ReceiptText} text="Cuando subas tickets de tus proveedores vas a ver acá qué insumos subieron y a cuántos platos afecta." />
          ) : (
            <ul className="divide-y divide-line">
              {m.moves.map((x) => (
                <li key={x.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{x.name}</p>
                    <p className="text-xs text-muted">Afecta a {x.dishes} plato{x.dishes === 1 ? "" : "s"}</p>
                  </div>
                  <span className={`chip tabular ${x.change > 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
                    {x.change > 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                    {x.change > 0 ? "+" : ""}{x.change.toLocaleString("es-AR", { maximumFractionDigits: 0 })}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card min-w-0">
          <Head icon={Trophy} title="Los que más te dejan" />
          <Ranking rows={m.ranked.slice(0, 5)} target={m.target} />
        </section>
        <section className="card min-w-0">
          <Head icon={ArrowDownRight} title="Los que menos te dejan" />
          <Ranking rows={[...m.ranked].reverse().slice(0, 5)} target={m.target} />
        </section>
        <section className="card min-w-0">
          <Head icon={PackageSearch} title="Insumos que más pesan" />
          {m.heavy.length === 0 ? <Empty icon={PackageSearch} text="Cargá precios de tus insumos para ver cuáles pesan más en tu carta." /> : (
            <ul className="space-y-3">
              {m.heavy.map((h) => (
                <li key={h.name}>
                  <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{h.name}</span><span className="tabular text-muted">{pct(Math.round(h.share))}</span></div>
                  <div className="h-2 rounded-full bg-stone-100"><div className="h-2 rounded-full bg-forest" style={{ width: `${h.share}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card min-w-0">
        <Head icon={Bike} title="Cuánto te queda por canal" action={{ label: "Editar comisiones", onClick: () => goTo("canales") }} />
        <div className="space-y-3">
          {m.perChannel.map((c) => (
            <div key={c.id} className="grid grid-cols-[110px_1fr_90px] items-center gap-3 text-sm sm:grid-cols-[160px_1fr_110px]">
              <span className="truncate font-medium">{c.name}{c.commission > 0 && <span className="text-muted"> · {pct(c.commission)}</span>}</span>
              <div className="h-3 rounded-full bg-stone-100">
                <div className={`h-3 rounded-full ${c.profit < 0 ? "bg-rose-500" : c.id === channelId ? "bg-brand" : "bg-forest/70"}`} style={{ width: `${(Math.abs(c.profit) / m.maxProfit) * 100}%` }} />
              </div>
              <span className={`tabular text-right font-bold ${c.profit < 0 ? "text-rose-700" : ""}`}>{money(c.profit)}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">Promedio por plato: precio del canal menos comisión menos ingredientes. No incluye sueldos, alquiler ni packaging.</p>
      </section>
    </div>
  );
}

function Head({ icon: Icon, title, action }: { icon: typeof Trophy; title: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 font-display text-base font-bold"><Icon className="h-4 w-4 text-brand" />{title}</h2>
      {action && <button onClick={action.onClick} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">{action.label}<ArrowRight className="h-3.5 w-3.5" /></button>}
    </div>
  );
}
function Empty({ icon: Icon, text }: { icon: typeof Trophy; text: string }) {
  return <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted"><Icon className="h-6 w-6 text-stone-300" />{text}</div>;
}
function Ranking({ rows, target }: { rows: BusinessData["margins"]; target: number }) {
  if (!rows.length) return <Empty icon={Trophy} text="Todavía no hay platos con precio." />;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.recipe_id}>
          <div className="mb-1 flex justify-between gap-2 text-sm">
            <span className="truncate font-medium">{r.name}</span>
            <span className={`tabular font-bold ${Number(r.profit_per_unit) < 0 ? "text-rose-700" : ""}`}>{money(r.profit_per_unit)}</span>
          </div>
          <CostBar value={r.food_cost_pct == null ? null : Number(r.food_cost_pct)} target={target} />
        </li>
      ))}
    </ul>
  );
}

function Onboarding({ hasIngredients, goTo }: { hasIngredients: boolean; goTo: (t: string) => void }) {
  const steps = [
    { done: true, title: "Creaste tu negocio", text: "Listo." },
    { done: false, title: "Subí la foto de tu carta", text: "La IA arma cada plato con una receta estimada.", cta: "Subir carta", go: "subir" },
    { done: hasIngredients, title: "Subí un ticket de tu proveedor", text: "Así los costos usan tus precios reales.", cta: "Subir ticket", go: "subir" },
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
      <div className="card p-6">
        <h2 className="text-xl font-extrabold">Arranquemos en 3 pasos</h2>
        <p className="mt-1 text-sm text-muted">En 10 minutos vas a ver cuánto te deja cada plato.</p>
        <ol className="mt-6 space-y-3">
          {steps.map((s, i) => (
            <li key={i} className={`flex items-center gap-4 rounded-xl border p-4 ${s.done ? "border-line bg-stone-50" : "border-line"}`}>
              {s.done ? <CheckCircle2 className="h-6 w-6 shrink-0 text-brand" /> : <Circle className="h-6 w-6 shrink-0 text-stone-300" />}
              <div className="flex-1">
                <p className={`font-semibold ${s.done ? "text-muted line-through" : ""}`}>{s.title}</p>
                <p className="text-sm text-muted">{s.text}</p>
              </div>
              {!s.done && s.cta && <button className="btn" onClick={() => goTo(s.go!)}><Camera className="h-4 w-4" />{s.cta}</button>}
            </li>
          ))}
        </ol>
      </div>
      <div className="card flex flex-col justify-center bg-forest p-6 text-white">
        <Gauge className="h-8 w-8 text-mint" />
        <h3 className="mt-3 text-lg font-bold">¿Qué es el food cost?</h3>
        <p className="mt-1 text-sm text-white/70">
          Es cuánto de lo que cobrás se va en ingredientes. Si una hamburguesa sale $10.000 y los ingredientes cuestan $3.000, tu food cost es 30%.
          La mayoría de los locales apunta a estar entre 28% y 35%.
        </p>
      </div>
    </div>
  );
}
