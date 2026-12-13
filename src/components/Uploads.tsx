"use client";
import { useState } from "react";
import { AlertTriangle, BookOpenText, Camera, Loader2, ReceiptText } from "lucide-react";
import { supabase, type Ingredient, type Unit } from "@/lib/supabase";
import type { BusinessData } from "@/lib/useBusinessData";
import { bigUnit, errMsg, money, pricePerBig, unitLabel } from "@/lib/format";

type TicketItem = {
  raw_name: string; matched_ingredient_id: string; suggested_name: string; base_unit: Unit;
  base_qty: number; total_price: number; confidence: "alta" | "media" | "baja";
};
type Ticket = { supplier: string; date: string; invoice_number: string; items: TicketItem[] };
type MenuDish = { name: string; category: string; sale_price: number; ingredients: { name: string; base_unit: Unit; qty: number }[] };
type Menu = { dishes: MenuDish[] };

const ERRORS: Record<string, string> = {
  duplicate: "Este ticket ya lo subiste antes.",
  ai_key_missing: "La lectura con IA todavía no está activada. Avisale al equipo.",
  rate_limited: "Hay mucha gente subiendo fotos ahora. Probá de nuevo en un minuto.",
  too_long: "La foto tiene demasiado texto. Probá sacar fotos por partes.",
  refused: "No pudimos leer esta imagen. Probá con otra foto.",
};

/** Shrinks photos to ~1600px JPEG so they upload fast on mobile data and any format the phone uses becomes JPEG. */
async function prepareFile(file: File): Promise<Blob> {
  if (file.type === "application/pdf") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/jpeg", 0.85));
  } catch {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.type)) return file;
    throw new Error("No pudimos abrir esa imagen. Probá sacando la foto directo desde la cámara.");
  }
}

export default function Uploads({ businessId, data, reload, goTo }: {
  businessId: string; data: BusinessData; reload: () => Promise<void>; goTo: (tab: string) => void;
}) {
  const [kind, setKind] = useState<"menu" | "ticket">(data.recipes.length ? "ticket" : "menu");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [review, setReview] = useState<{ uploadId: string; ticket?: Ticket; menu?: Menu } | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setErr(null); setReview(null);
    const sb = supabase();
    try {
      setBusy("Subiendo la foto…");
      const blob = await prepareFile(file);
      const { data: up, error } = await sb.from("uploads").insert({ business_id: businessId, kind }).select().single();
      if (error) throw error;
      const ext = blob.type === "application/pdf" ? "pdf" : "jpg";
      const path = `${businessId}/${up.id}.${ext}`;
      const { error: stErr } = await sb.storage.from("uploads").upload(path, blob, { contentType: blob.type || "image/jpeg" });
      if (stErr) throw stErr;
      await sb.from("uploads").update({ storage_path: path }).eq("id", up.id);
      setBusy(kind === "menu" ? "Leyendo tu carta y armando recetas… (tarda 1 o 2 minutos, no cierres la página)" : "Leyendo el ticket…");
      const { data: res, error: fnErr } = await sb.functions.invoke("parse-upload", { body: { upload_id: up.id } });
      if (fnErr) {
        let code = "";
        try { code = (await (fnErr as { context?: Response }).context?.json())?.error ?? ""; } catch { /* ignore */ }
        throw new Error(ERRORS[code] ?? "No pudimos leer la foto. Probá con más luz y que se vea entera.");
      }
      setReview(kind === "menu" ? { uploadId: up.id, menu: res.parsed } : { uploadId: up.id, ticket: res.parsed });
    } catch (e) {
      setErr(errMsg(e));
    } finally { setBusy(null); }
  }

  return (
    <div className="space-y-4">
      <div className="seg">
        {([["menu", "Mi carta", BookOpenText], ["ticket", "Ticket o factura", ReceiptText]] as const).map(([k, l, I]) => (
          <button key={k} data-on={kind === k} onClick={() => { setKind(k); setReview(null); }} className="py-2.5"><I className="h-4 w-4" />{l}</button>
        ))}
      </div>
      <div className="card flex flex-col items-center gap-4 border-2 border-dashed border-line p-8 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest text-mint">{kind === "menu" ? <BookOpenText className="h-7 w-7" /> : <ReceiptText className="h-7 w-7" />}</span>
        <p className="max-w-lg text-sm text-stone-700">
          {kind === "menu"
            ? "Sacale una foto a tu carta (o subí el PDF). Armamos cada plato con sus gramos estimados y vos los corregís con un toque."
            : "Sacale una foto al ticket, factura o remito de tu proveedor, o una captura de la lista de precios que te manda por WhatsApp. Se actualizan los precios de tus insumos y lo que te queda en todos tus platos."}
        </p>
        <label className={`btn cursor-pointer ${busy ? "pointer-events-none opacity-50" : ""}`}>
          <Camera className="h-4 w-4" />Sacar o elegir foto
          <input type="file" accept="image/*,application/pdf" className="hidden" disabled={!!busy}
            onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {busy && <p className="inline-flex items-center gap-2 text-sm font-medium text-brand"><Loader2 className="h-4 w-4 animate-spin" />{busy}</p>}
        {err && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{err}</p>}
      </div>
      {review?.ticket && <TicketReview uploadId={review.uploadId} ticket={review.ticket} data={data} businessId={businessId}
        done={async () => { setReview(null); await reload(); goTo("platos"); }} />}
      {review?.menu && <MenuReview uploadId={review.uploadId} menu={review.menu} data={data} businessId={businessId}
        done={async () => { setReview(null); await reload(); goTo("platos"); }} />}
    </div>
  );
}

function TicketReview({ uploadId, ticket, data, businessId, done }: {
  uploadId: string; ticket: Ticket; data: BusinessData; businessId: string; done: () => Promise<void>;
}) {
  const byId = new Map(data.ingredients.map((i) => [i.id, i]));
  const byName = (n: string) => data.ingredients.find((i) => i.name.toLowerCase() === n.toLowerCase());
  const [rows, setRows] = useState(ticket.items.map((it) => {
    const match = byId.get(it.matched_ingredient_id) ?? byName(it.suggested_name);
    return { ...it, on: it.total_price > 0 && it.base_qty > 0, target: match?.id ?? "new", name: it.suggested_name };
  }));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (i: number, patch: Partial<(typeof rows)[number]>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  async function confirm() {
    setSaving(true); setErr(null);
    const sb = supabase();
    try {
      for (const r of rows.filter((x) => x.on)) {
        if (r.target !== "new") {
          const ing = byId.get(r.target) as Ingredient;
          // keep the ingredient's own unit; the AI's unit must match for the quantity to make sense
          if (ing.base_unit !== r.base_unit) throw new Error(`"${r.raw_name}": la unidad (${unitLabel[r.base_unit]}) no coincide con ${ing.name} (${unitLabel[ing.base_unit]}). Corregilo a mano en Insumos.`);
          const { error } = await sb.from("ingredients").update({ purchase_qty: r.base_qty, purchase_price: r.total_price, purchase_desc: r.raw_name }).eq("id", ing.id);
          if (error) throw error;
        } else {
          const { error } = await sb.from("ingredients").insert({
            business_id: businessId, name: r.name.trim(), base_unit: r.base_unit, purchase_qty: r.base_qty, purchase_price: r.total_price, purchase_desc: r.raw_name,
          });
          if (error) throw error.code === "23505" ? new Error(`Ya existe un insumo "${r.name}". Elegilo en la lista en vez de "nuevo".`) : error;
        }
      }
      await sb.from("uploads").update({ status: "confirmed" }).eq("id", uploadId);
      await done();
    } catch (e) { setErr(errMsg(e)); } finally { setSaving(false); }
  }

  return (
    <div className="card space-y-3">
      <h3 className="font-bold">Revisá lo que leímos {ticket.supplier && `· ${ticket.supplier}`}</h3>
      <p className="text-sm text-muted">Destildá lo que no sea un insumo de cocina. Nada cambia hasta que confirmes.</p>
      {rows.map((r, i) => {
        const cur = r.target !== "new" ? byId.get(r.target) : undefined;
        const newPer = r.base_qty > 0 ? pricePerBig(r.total_price, r.base_qty, r.base_unit) : 0;
        const oldPer = cur?.purchase_price ? pricePerBig(cur.purchase_price, cur.purchase_qty, cur.base_unit) : 0;
        const delta = oldPer ? ((newPer - oldPer) / oldPer) * 100 : null;
        return (
          <div key={i} className={`rounded-xl border p-3 ${r.on ? "border-stone-200" : "border-dashed border-stone-200 opacity-50"} ${r.confidence === "baja" ? "bg-amber-50" : ""}`}>
            <div className="flex flex-wrap items-center gap-2">
              <input type="checkbox" className="h-5 w-5" checked={r.on} onChange={(e) => set(i, { on: e.target.checked })} />
              <span className="flex-1 text-sm text-muted">{r.raw_name}{r.confidence === "baja" && <span className="ml-1 inline-flex items-center gap-1 font-semibold text-amber-700"><AlertTriangle className="h-3.5 w-3.5" />revisá</span>}</span>
              <span className="font-semibold">{money(r.total_price)}</span>
            </div>
            {r.on && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                <select className="input w-auto" value={r.target} onChange={(e) => set(i, { target: e.target.value })}>
                  <option value="new">+ Insumo nuevo</option>
                  {data.ingredients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
                {r.target === "new" && <input className="input w-40" value={r.name} onChange={(e) => set(i, { name: e.target.value })} />}
                <input className="input w-24" type="number" step="any" value={r.base_qty} onChange={(e) => set(i, { base_qty: Number(e.target.value) })} />
                <span>{unitLabel[r.base_unit]}</span>
                <span className="text-muted">= {money(newPer)}/{bigUnit[r.base_unit]}</span>
                {delta != null && Math.abs(delta) >= 0.5 && (
                  <span className={`rounded-full px-2 py-0.5 font-semibold ${delta > 0 ? "bg-red-100 text-rose-800" : "bg-green-100 text-green-800"}`}>
                    {delta > 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(0)}% vs antes
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
      {err && <p className="text-sm text-rose-700">{err}</p>}
      <button className="btn w-full" disabled={saving || !rows.some((r) => r.on)} onClick={confirm}>{saving ? "Guardando…" : "Confirmar y actualizar costos"}</button>
    </div>
  );
}

function MenuReview({ uploadId, menu, data, businessId, done }: {
  uploadId: string; menu: Menu; data: BusinessData; businessId: string; done: () => Promise<void>;
}) {
  const existing = new Set(data.recipes.map((r) => r.name.toLowerCase()));
  const [on, setOn] = useState(menu.dishes.map((d) => !existing.has(d.name.toLowerCase())));
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function confirm() {
    setSaving(true); setErr(null);
    const sb = supabase();
    try {
      const ingByName = new Map(data.ingredients.map((i) => [i.name.toLowerCase(), i.id]));
      const chosen = menu.dishes.filter((_, i) => on[i]);
      // 1) create every missing ingredient in one call
      const missing = new Map<string, { name: string; base_unit: Unit }>();
      for (const d of chosen) for (const ing of d.ingredients) {
        const k = ing.name.trim().toLowerCase();
        if (!ingByName.has(k) && !missing.has(k)) missing.set(k, { name: ing.name.trim(), base_unit: ing.base_unit });
      }
      if (missing.size) {
        setProgress(`Creando ${missing.size} insumos…`);
        const { data: created, error } = await sb.from("ingredients")
          .insert([...missing.values()].map((m) => ({ business_id: businessId, name: m.name, base_unit: m.base_unit, purchase_qty: m.base_unit === "u" ? 1 : 1000, purchase_price: 0 })))
          .select("id,name");
        if (error) throw error;
        for (const c of created ?? []) ingByName.set(c.name.toLowerCase(), c.id);
      }
      // 2) create dishes and their items
      let n = 0;
      for (const d of chosen) {
        setProgress(`Armando platos… ${++n}/${chosen.length}`);
        const { data: r, error } = await sb.from("recipes").insert({
          business_id: businessId, name: d.name.trim(), category: d.category || null, sale_price: d.sale_price > 0 ? d.sale_price : null,
        }).select("id").single();
        if (error) { if (error.code === "23505") continue; throw error; }
        const items = new Map<string, number>();
        for (const ing of d.ingredients) {
          const id = ingByName.get(ing.name.trim().toLowerCase());
          if (id && ing.qty > 0) items.set(id, (items.get(id) ?? 0) + ing.qty);
        }
        if (items.size) {
          const { error: e2 } = await sb.from("recipe_items").insert([...items].map(([ingredient_id, qty]) => ({ recipe_id: r.id, ingredient_id, qty })));
          if (e2) throw e2;
        }
      }
      await sb.from("uploads").update({ status: "confirmed" }).eq("id", uploadId);
      await done();
    } catch (e) { setErr(errMsg(e)); } finally { setSaving(false); setProgress(""); }
  }

  return (
    <div className="card space-y-3">
      <h3 className="font-bold">Encontramos {menu.dishes.length} platos</h3>
      <p className="text-sm text-muted">Las recetas son una estimación para arrancar. Después, en Recetas, ajustás las cantidades a las tuyas.</p>
      {menu.dishes.map((d, i) => (
        <label key={i} className={`flex gap-3 rounded-xl border border-stone-200 p-3 ${on[i] ? "" : "opacity-50"}`}>
          <input type="checkbox" className="mt-1 h-5 w-5" checked={on[i]} onChange={(e) => setOn(on.map((v, j) => (j === i ? e.target.checked : v)))} />
          <span className="flex-1">
            <span className="font-semibold">{d.name}</span> <span className="text-muted">{d.sale_price > 0 ? money(d.sale_price) : ""}</span>
            {existing.has(d.name.toLowerCase()) && <span className="ml-2 text-xs text-amber-700">ya lo tenés</span>}
            <span className="block text-xs text-muted">{d.ingredients.map((x) => `${x.name} ${x.qty}${unitLabel[x.base_unit]}`).join(" · ")}</span>
          </span>
        </label>
      ))}
      {err && <p className="text-sm text-rose-700">{err}</p>}
      {progress && <p className="text-sm text-brand">{progress}</p>}
      <button className="btn w-full" disabled={saving || !on.some(Boolean)} onClick={confirm}>{saving ? "Guardando…" : `Agregar ${on.filter(Boolean).length} platos`}</button>
    </div>
  );
}
