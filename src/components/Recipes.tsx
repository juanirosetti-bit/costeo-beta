"use client";
import { useState } from "react";
import { AlertTriangle, ArrowLeft, ChefHat, CookingPot, Plus, Trash2, X } from "lucide-react";
import { incompleteRecipes } from "@/lib/incomplete";
import { supabase, type Recipe } from "@/lib/supabase";
import type { BusinessData } from "@/lib/useBusinessData";
import { errMsg, money, unitLabel } from "@/lib/format";

export default function Recipes({ businessId, data, reload }: { businessId: string; data: BusinessData; reload: () => Promise<void> }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const recipe = data.recipes.find((r) => r.id === selected);

  async function create(isSub: boolean) {
    const base = isSub ? "Nueva preparación" : "Nuevo plato";
    let name = base, n = 2;
    while (data.recipes.some((r) => r.name === name)) name = `${base} ${n++}`;
    const { data: r, error } = await supabase().from("recipes").insert({
      business_id: businessId, name, is_subrecipe: isSub, yield_qty: isSub ? 1000 : 1, yield_unit: isSub ? "g" : "u",
    }).select().single();
    if (error) { setErr(errMsg(error)); return; }
    await reload(); setSelected(r.id);
  }

  if (recipe) return <Editor key={recipe.id} recipe={recipe} data={data} reload={reload} back={() => setSelected(null)} />;

  const incomplete = incompleteRecipes(data);
  const costOf = (id: string) => (incomplete.has(id) ? null : data.margins.find((m) => m.recipe_id === id)?.unit_cost);
  return (
    <div className="space-y-4">
      {err && <p className="text-sm text-rose-700">{err}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn" onClick={() => create(false)}><Plus className="h-4 w-4" />Plato</button>
        <button className="btn-ghost" onClick={() => create(true)}><Plus className="h-4 w-4" />Preparación (salsa, masa, guarnición)</button>
      </div>
      {[false, true].map((sub) => {
        const list = data.recipes.filter((r) => r.is_subrecipe === sub);
        if (!list.length) return null;
        return (
          <section key={String(sub)} className="space-y-2">
            <h2 className="flex items-center gap-2 font-display font-bold">{sub ? <CookingPot className="h-4 w-4 text-brand" /> : <ChefHat className="h-4 w-4 text-brand" />}{sub ? "Preparaciones" : "Platos"}</h2>
            {list.map((r) => (
              <button key={r.id} onClick={() => setSelected(r.id)} className="card flex w-full items-center justify-between text-left hover:border-brand/40">
                <span><span className="font-semibold">{r.name}</span>
                  <span className="ml-2 text-xs text-muted">{data.items.filter((i) => i.recipe_id === r.id).length} ingredientes</span></span>
                <span className="text-right text-sm text-muted">{sub ? "" : incomplete.has(r.id) ? <span className="chip bg-amber-50 text-amber-800">Faltan precios</span> : `cuesta ${money(costOf(r.id))} · vendés a ${money(r.sale_price)}`}</span>
              </button>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function Editor({ recipe, data, reload, back }: { recipe: Recipe; data: BusinessData; reload: () => Promise<void>; back: () => void }) {
  const [form, setForm] = useState({
    name: recipe.name, category: recipe.category ?? "", sale_price: recipe.sale_price ?? "", yield_qty: recipe.yield_qty,
    target: recipe.target_food_cost_pct,
  });
  const [pick, setPick] = useState("");
  const [qty, setQty] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const missing = incompleteRecipes(data).has(recipe.id);
  const items = data.items.filter((i) => i.recipe_id === recipe.id);
  const sb = supabase();

  async function saveHeader() {
    const { error } = await sb.from("recipes").update({
      name: form.name, category: form.category || null, sale_price: form.sale_price === "" ? null : Number(form.sale_price),
      yield_qty: Number(form.yield_qty) || 1, target_food_cost_pct: Number(form.target) || 30, updated_at: new Date().toISOString(),
    }).eq("id", recipe.id);
    if (error) setErr(errMsg(error)); else { setErr(null); reload(); }
  }
  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!pick || !(Number(qty) > 0)) return;
    const [kind, id] = pick.split(":");
    const { error } = await sb.from("recipe_items").insert({
      recipe_id: recipe.id, qty: Number(qty), ingredient_id: kind === "i" ? id : null, subrecipe_id: kind === "r" ? id : null,
    });
    if (error) setErr(errMsg(error)); else { setPick(""); setQty(""); setErr(null); reload(); }
  }
  async function updateQty(id: string, v: number) {
    if (!(v > 0)) return;
    const { error } = await sb.from("recipe_items").update({ qty: v }).eq("id", id);
    if (error) setErr(errMsg(error)); else reload();
  }
  async function removeItem(id: string) {
    const { error } = await sb.from("recipe_items").delete().eq("id", id);
    if (error) setErr(errMsg(error)); else reload();
  }
  async function removeRecipe() {
    const { error } = await sb.from("recipes").delete().eq("id", recipe.id);
    if (error) setErr(error.code === "23503" ? "Esta preparación se usa en otro plato. Sacala de ahí primero." : errMsg(error));
    else { await reload(); back(); }
  }

  const unitOf = (i: { ingredient_id: string | null; subrecipe_id: string | null }) =>
    i.ingredient_id ? data.ingredients.find((x) => x.id === i.ingredient_id)?.base_unit ?? "g"
      : data.recipes.find((x) => x.id === i.subrecipe_id)?.yield_unit ?? "g";
  const pickedUnit = pick ? unitOf(pick.startsWith("i:") ? { ingredient_id: pick.slice(2), subrecipe_id: null } : { ingredient_id: null, subrecipe_id: pick.slice(2) }) : "g";
  const margins = data.margins.filter((m) => m.recipe_id === recipe.id);

  return (
    <div className="space-y-4">
      <button className="inline-flex items-center gap-1 text-sm font-semibold text-brand" onClick={back}><ArrowLeft className="h-4 w-4" />Volver</button>
      {err && <p className="text-sm text-rose-700">{err}</p>}
      <div className="card grid gap-3 sm:grid-cols-2">
        <div><label className="label">Nombre</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} onBlur={saveHeader} /></div>
        {recipe.is_subrecipe ? (
          <div><label className="label">Rinde ({unitLabel[recipe.yield_unit]})</label>
            <input className="input" type="number" min={1} value={form.yield_qty} onChange={(e) => setForm({ ...form, yield_qty: Number(e.target.value) })} onBlur={saveHeader} /></div>
        ) : (<>
          <div><label className="label">Categoría</label><input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} onBlur={saveHeader} /></div>
          <div><label className="label">Precio de venta en salón $</label>
            <input className="input" type="number" min={0} value={form.sale_price} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} onBlur={saveHeader} /></div>
          <div><label className="label">Costo objetivo (% del precio)</label>
            <input className="input" type="number" min={5} max={90} value={form.target} onChange={(e) => setForm({ ...form, target: Number(e.target.value) })} onBlur={saveHeader} /></div>
        </>)}
      </div>

      {missing && (
        <p className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><AlertTriangle className="h-4 w-4 shrink-0" />Algún insumo de esta receta no tiene precio, así que el costo todavía no es real. Cargalo en Insumos.</p>
      )}
      {!recipe.is_subrecipe && !missing && margins.length > 0 && (
        <div className="card flex flex-wrap gap-6">
          <div><p className="text-xs text-muted">Costo por porción</p><p className="tabular font-display text-xl font-extrabold">{money(margins[0].unit_cost)}</p></div>
          {margins.map((m) => (
            <div key={m.channel_id}><p className="text-xs text-muted">Te queda en {m.channel}</p>
              <p className={`tabular font-display text-xl font-extrabold ${(m.profit_per_unit ?? 0) < 0 ? "text-rose-700" : "text-brand"}`}>{money(m.profit_per_unit)}</p></div>
          ))}
        </div>
      )}

      <div className="card space-y-2">
        <h3 className="font-display font-bold">Ingredientes {recipe.is_subrecipe ? `(para ${recipe.yield_qty} ${unitLabel[recipe.yield_unit]})` : "(por porción)"}</h3>
        {items.map((i) => {
          const name = i.ingredient_id ? data.ingredients.find((x) => x.id === i.ingredient_id)?.name : `${data.recipes.find((x) => x.id === i.subrecipe_id)?.name} (preparación)`;
          return (
            <div key={i.id} className="flex items-center gap-2">
              <span className="flex-1">{name}</span>
              <input className="input w-28" type="number" step="any" min={0} defaultValue={i.qty} onBlur={(e) => Number(e.target.value) !== i.qty && updateQty(i.id, Number(e.target.value))} />
              <span className="w-10 text-sm text-muted">{unitLabel[unitOf(i)]}</span>
              <button className="btn-icon" onClick={() => removeItem(i.id)} aria-label="Quitar"><X className="h-4 w-4" /></button>
            </div>
          );
        })}
        <form onSubmit={addItem} className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
          <select className="input flex-1" value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">Elegí un insumo o preparación…</option>
            <optgroup label="Insumos">{data.ingredients.map((x) => <option key={x.id} value={`i:${x.id}`}>{x.name}</option>)}</optgroup>
            <optgroup label="Preparaciones">{data.recipes.filter((x) => x.is_subrecipe && x.id !== recipe.id).map((x) => <option key={x.id} value={`r:${x.id}`}>{x.name}</option>)}</optgroup>
          </select>
          <input className="input w-28" type="number" step="any" min={0} placeholder="Cantidad" value={qty} onChange={(e) => setQty(e.target.value)} />
          <span className="w-10 text-sm text-muted">{unitLabel[pickedUnit]}</span>
          <button className="btn"><Plus className="h-4 w-4" />Agregar</button>
        </form>
        <p className="text-xs text-muted">¿No está el insumo? Agregalo en la pestaña Insumos.</p>
      </div>
      <button className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ${confirmDel ? "bg-rose-600 text-white" : "text-rose-700 hover:bg-rose-50"}`}
        onClick={() => (confirmDel ? removeRecipe() : setConfirmDel(true))} onBlur={() => setConfirmDel(false)}>
        <Trash2 className="h-4 w-4" />{confirmDel ? "Tocá de nuevo para borrar" : `Borrar ${recipe.is_subrecipe ? "preparación" : "plato"}`}
      </button>
    </div>
  );
}
