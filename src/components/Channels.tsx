"use client";
import { useState } from "react";
import { Bike, Check, Plus, Trash2 } from "lucide-react";
import { supabase, type Channel } from "@/lib/supabase";
import type { BusinessData } from "@/lib/useBusinessData";
import { errMsg } from "@/lib/format";

export default function Channels({ businessId, data, reload }: { businessId: string; data: BusinessData; reload: () => Promise<void> }) {
  const [newName, setNewName] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase().from("channels").insert({ business_id: businessId, name: newName.trim() });
    if (error) setErr(error.code === "23505" ? "Ya tenés un canal con ese nombre." : errMsg(error)); else { setErr(null); setNewName(""); reload(); }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Poné la comisión real que te cobra cada app (incluí descuentos y publicidad obligatoria si los pagás vos). Si en una app cobrás más caro, poné cuánto más en &quot;recargo&quot;.</p>
      {err && <p className="text-sm text-rose-700">{err}</p>}
      {data.channels.map((c) => <Row key={`${c.id}-${c.commission_pct}-${c.price_markup_pct}-${c.name}`} c={c} reload={reload} onError={setErr} />)}
      <form onSubmit={add} className="flex gap-2">
        <input className="input" placeholder="Otro canal (ej. Mercado Pago Delivery)" required value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button className="btn shrink-0"><Plus className="h-4 w-4" />Agregar</button>
      </form>
    </div>
  );
}

function Row({ c, reload, onError }: { c: Channel; reload: () => Promise<void>; onError: (m: string | null) => void }) {
  const [name, setName] = useState(c.name);
  const [commission, setCommission] = useState(String(c.commission_pct));
  const [markup, setMarkup] = useState(String(c.price_markup_pct));
  const [saving, setSaving] = useState(false);
  const dirty = name.trim() !== c.name || Number(commission) !== Number(c.commission_pct) || Number(markup) !== Number(c.price_markup_pct);

  async function save() {
    const com = Number(commission);
    if (!(com >= 0 && com < 100)) { onError("La comisión tiene que estar entre 0 y 99%."); return; }
    setSaving(true);
    const { error } = await supabase().from("channels").update({ name: name.trim() || c.name, commission_pct: com, price_markup_pct: Number(markup) || 0 }).eq("id", c.id);
    setSaving(false);
    if (error) onError(errMsg(error)); else { onError(null); reload(); }
  }
  async function remove() {
    const { error } = await supabase().from("channels").delete().eq("id", c.id);
    if (error) onError(errMsg(error)); else reload();
  }

  return (
    <div className={`card flex flex-wrap items-end gap-3 ${dirty ? "border-brand/40" : ""}`}>
      <span className="hidden h-10 w-10 items-center justify-center rounded-xl bg-forest text-mint sm:flex"><Bike className="h-5 w-5" /></span>
      <div className="min-w-32 flex-1"><label className="label">Canal</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="w-28"><label className="label">Comisión %</label>
        <input className="input" type="number" step="0.5" min={0} max={99} value={commission} onChange={(e) => setCommission(e.target.value)} /></div>
      <div className="w-28"><label className="label">Recargo %</label>
        <input className="input" type="number" step="1" value={markup} onChange={(e) => setMarkup(e.target.value)} /></div>
      <button className="btn" disabled={!dirty || saving} onClick={save}>{saving ? "…" : <><Check className="h-4 w-4" />Guardar</>}</button>
      <button className="btn-icon" onClick={remove} aria-label="Quitar"><Trash2 className="h-4 w-4" /></button>
    </div>
  );
}
