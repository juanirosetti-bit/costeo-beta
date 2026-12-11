"use client";
import { useState } from "react";
import { Check, Plus, Search, Trash2 } from "lucide-react";
import { supabase, type Ingredient, type Unit } from "@/lib/supabase";
import type { BusinessData } from "@/lib/useBusinessData";
import { bigUnit, errMsg, money, pricePerBig } from "@/lib/format";

const toBase = (qtyBig: number, unit: Unit) => (unit === "u" ? qtyBig : qtyBig * 1000);
const fromBase = (qty: number, unit: Unit) => (unit === "u" ? qty : qty / 1000);

export default function Ingredients({ businessId, data, reload }: { businessId: string; data: BusinessData; reload: () => Promise<void> }) {
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const list = data.ingredients.filter((i) => i.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Poné lo que pagaste la última vez. Ej: &quot;compré 5 kg a $45.000&quot;. La merma es lo que se tira o se pierde (cáscara, grasa, hueso).</p>
      <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input className="input pl-9" placeholder="Buscar insumo" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {err && <p className="text-sm text-rose-700">{err}</p>}
      <NewIngredient businessId={businessId} onDone={reload} onError={setErr} />
      <div className="space-y-2">
        {list.map((i) => <Row key={`${i.id}-${i.price_updated_at}`} ing={i} reload={reload} onError={setErr} />)}
        {!list.length && <p className="text-muted">No hay insumos todavía.</p>}
      </div>
    </div>
  );
}

function Row({ ing, reload, onError }: { ing: Ingredient; reload: () => Promise<void>; onError: (m: string | null) => void }) {
  const [qty, setQty] = useState(String(fromBase(ing.purchase_qty, ing.base_unit)));
  const [price, setPrice] = useState(String(ing.purchase_price || ""));
  const [waste, setWaste] = useState(String(ing.waste_pct));
  const [saving, setSaving] = useState(false);
  const dirty = Number(qty) !== fromBase(ing.purchase_qty, ing.base_unit) || Number(price) !== ing.purchase_price || Number(waste) !== ing.waste_pct;

  async function save() {
    if (!(Number(qty) > 0)) { onError("La cantidad tiene que ser mayor a 0."); return; }
    setSaving(true);
    const { error } = await supabase().from("ingredients").update({
      purchase_qty: toBase(Number(qty), ing.base_unit), purchase_price: Number(price) || 0, waste_pct: Number(waste) || 0,
    }).eq("id", ing.id);
    setSaving(false);
    if (error) onError(errMsg(error)); else { onError(null); reload(); }
  }
  async function remove() {
    const { error } = await supabase().from("ingredients").delete().eq("id", ing.id);
    if (error) onError(error.code === "23503" ? `"${ing.name}" se usa en una receta. Sacalo de la receta primero.` : errMsg(error));
    else reload();
  }

  return (
    <div className={`card flex flex-wrap items-end gap-3 ${!ing.purchase_price ? "border-amber-200 bg-amber-50/60" : ""}`}>
      <div className="min-w-36 flex-1">
        <p className="font-semibold">{ing.name}</p>
        <p className="text-xs text-muted">
          {ing.purchase_price ? `${money(pricePerBig(ing.purchase_price, ing.purchase_qty, ing.base_unit))} por ${bigUnit[ing.base_unit]} · actualizado ${new Date(ing.price_updated_at).toLocaleDateString("es-AR")}` : "Falta el precio"}
        </p>
      </div>
      <div className="w-28"><label className="label">Compré ({bigUnit[ing.base_unit]})</label>
        <input className="input" type="number" step="any" min={0} value={qty} onChange={(e) => setQty(e.target.value)} /></div>
      <div className="w-32"><label className="label">Pagué $</label>
        <input className="input" type="number" step="any" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></div>
      <div className="w-24"><label className="label">Merma %</label>
        <input className="input" type="number" step="1" min={0} max={95} value={waste} onChange={(e) => setWaste(e.target.value)} /></div>
      <button className="btn text-sm" disabled={!dirty || saving} onClick={save}>{saving ? "…" : <><Check className="h-4 w-4" />Guardar</>}</button>
      <button className="btn-icon" onClick={remove} title="Borrar" aria-label="Borrar"><Trash2 className="h-4 w-4" /></button>
    </div>
  );
}

function NewIngredient({ businessId, onDone, onError }: { businessId: string; onDone: () => Promise<void>; onError: (m: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState<Unit>("g");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");
  if (!open) return <button className="btn-ghost" onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Agregar insumo</button>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase().from("ingredients").insert({
      business_id: businessId, name: name.trim(), base_unit: unit, purchase_qty: toBase(Number(qty) || 1, unit), purchase_price: Number(price) || 0,
    });
    if (error) onError(error.code === "23505" ? "Ya tenés un insumo con ese nombre." : errMsg(error));
    else { onError(null); setName(""); setPrice(""); setOpen(false); onDone(); }
  }
  return (
    <form onSubmit={submit} className="card flex flex-wrap items-end gap-3 border-brand/40">
      <div className="min-w-36 flex-1"><label className="label">Nombre</label><input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="w-32"><label className="label">Se mide en</label>
        <select className="input" value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
          <option value="g">kilos</option><option value="ml">litros</option><option value="u">unidades</option>
        </select></div>
      <div className="w-28"><label className="label">Compré ({bigUnit[unit]})</label><input className="input" type="number" step="any" min={0} value={qty} onChange={(e) => setQty(e.target.value)} /></div>
      <div className="w-32"><label className="label">Pagué $</label><input className="input" type="number" step="any" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></div>
      <button className="btn text-sm">Agregar</button>
      <button type="button" className="btn-ghost text-sm" onClick={() => setOpen(false)}>Cancelar</button>
    </form>
  );
}
