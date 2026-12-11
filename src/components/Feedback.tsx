"use client";
import { useState } from "react";
import { HeartHandshake, Send } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { errMsg } from "@/lib/format";

export default function Feedback({ businessId }: { businessId: string }) {
  const [rating, setRating] = useState<number | null>(null);
  const [wouldPay, setWouldPay] = useState<"si" | "tal_vez" | "no" | null>(null);
  const [price, setPrice] = useState("");
  const [comment, setComment] = useState("");
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase().from("feedback").insert({
      business_id: businessId, rating, would_pay: wouldPay, price_ok_ars: price ? Number(price) : null, comment: comment || null,
    });
    if (error) setErr(errMsg(error)); else setDone(true);
  }

  if (done) return <div className="card flex flex-col items-center gap-2 p-8 text-center"><HeartHandshake className="h-8 w-8 text-brand" /><p className="text-xl font-bold">¡Gracias!</p><p className="text-muted">Lo leemos todo. Te vamos a escribir por WhatsApp.</p></div>;

  return (
    <form onSubmit={submit} className="card space-y-5 p-6">
      <div>
        <p className="label">Del 0 al 10, ¿cuánto se lo recomendarías a otro dueño de un local?</p>
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: 11 }, (_, n) => (
            <button type="button" key={n} onClick={() => setRating(n)}
              className={`h-10 w-10 rounded-lg font-bold transition ${rating === n ? (n >= 9 ? "bg-brand text-white" : n >= 7 ? "bg-amber-400 text-ink" : "bg-rose-500 text-white") : "bg-stone-100 hover:bg-stone-200"}`}>{n}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">¿Pagarías por esto todos los meses?</p>
        <div className="flex gap-2">
          {([["si", "Sí"], ["tal_vez", "Tal vez"], ["no", "No"]] as const).map(([v, l]) => (
            <button type="button" key={v} onClick={() => setWouldPay(v)}
              className={`rounded-lg px-4 py-2 font-semibold transition ${wouldPay === v ? "bg-forest text-white" : "bg-stone-100 hover:bg-stone-200"}`}>{l}</button>
          ))}
        </div>
      </div>
      <div><label className="label">¿Cuánto te parecería un precio justo por mes? (en pesos)</label>
        <input className="input" type="number" min={0} step={1000} value={price} onChange={(e) => setPrice(e.target.value)} /></div>
      <div><label className="label">¿Qué te faltó, qué no entendiste, qué te sirvió?</label>
        <textarea className="input min-h-28" value={comment} onChange={(e) => setComment(e.target.value)} /></div>
      {err && <p className="text-sm text-rose-700">{err}</p>}
      <button className="btn" disabled={rating == null || !wouldPay}><Send className="h-4 w-4" />Enviar</button>
    </form>
  );
}
