"use client";
import { useState } from "react";
import { Bike, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { BusinessData } from "@/lib/useBusinessData";
import { errMsg } from "@/lib/format";

export default function Channels({ businessId, data, reload }: { businessId: string; data: BusinessData; reload: () => Promise<void> }) {
  const [newName, setNewName] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function save(id: string, patch: Record<string, number | string>) {
    const { error } = await supabase().from("channels").update(patch).eq("id", id);
    if (error) setErr(errMsg(error)); else { setErr(null); reload(); }
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase().from("channels").insert({ business_id: businessId, name: newName });
    if (error) setErr(errMsg(error)); else { setNewName(""); reload(); }
  }
  async function remove(id: string) {
    const { error } = await supabase().from("channels").delete().eq("id", id);
    if (error) setErr(errMsg(error)); else reload();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Poné la comisión real que te cobra cada app (incluí descuentos y publicidad obligatoria si los pagás vos). Si en una app cobrás más caro, poné cuánto más en &quot;recargo&quot;.</p>
      {err && <p className="text-sm text-rose-700">{err}</p>}
      {data.channels.map((c) => (
        <div key={c.id} className="card flex flex-wrap items-end gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-mint"><Bike className="h-5 w-5" /></span>
          <div className="min-w-32 flex-1"><label className="label">Canal</label>
            <input className="input" defaultValue={c.name} onBlur={(e) => e.target.value !== c.name && save(c.id, { name: e.target.value })} /></div>
          <div className="w-32"><label className="label">Comisión %</label>
            <input className="input" type="number" step="0.5" min={0} max={99} defaultValue={c.commission_pct}
              onBlur={(e) => Number(e.target.value) !== c.commission_pct && save(c.id, { commission_pct: Number(e.target.value) })} /></div>
          <div className="w-32"><label className="label">Recargo %</label>
            <input className="input" type="number" step="1" defaultValue={c.price_markup_pct}
              onBlur={(e) => Number(e.target.value) !== c.price_markup_pct && save(c.id, { price_markup_pct: Number(e.target.value) })} /></div>
          <button className="btn-icon" onClick={() => remove(c.id)} aria-label="Quitar"><Trash2 className="h-4 w-4" /></button>
        </div>
      ))}
      <form onSubmit={add} className="flex gap-2">
        <input className="input" placeholder="Otro canal (ej. Mercado Pago Delivery)" required value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button className="btn"><Plus className="h-4 w-4" />Agregar</button>
      </form>
    </div>
  );
}
