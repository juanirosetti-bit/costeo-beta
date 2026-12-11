"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, type Business } from "@/lib/supabase";
import { useBusinessData } from "@/lib/useBusinessData";
import { errMsg } from "@/lib/format";
import Dishes from "@/components/Dishes";
import Ingredients from "@/components/Ingredients";
import Recipes from "@/components/Recipes";
import Uploads from "@/components/Uploads";
import Channels from "@/components/Channels";
import Feedback from "@/components/Feedback";

const TABS = [
  { id: "platos", label: "Mis platos" },
  { id: "subir", label: "Subir foto" },
  { id: "insumos", label: "Insumos" },
  { id: "recetas", label: "Recetas" },
  { id: "canales", label: "Canales" },
  { id: "opinion", label: "Tu opinión" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default function AppPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState<Business | null>(null);
  const [tab, setTab] = useState<Tab>("platos");
  const [now, setNow] = useState(0);
  const { data, error, reload } = useBusinessData(business?.id ?? null);

  useEffect(() => {
    (async () => {
      const sb = supabase();
      const { data: s } = await sb.auth.getSession();
      if (!s.session) { router.replace("/"); return; }
      const { data: b } = await sb.from("businesses").select("*").order("created_at").limit(1).maybeSingle();
      setBusiness(b as Business | null);
      setNow(Date.now());
      setLoading(false);
    })();
  }, [router]);

  if (loading) return <p className="p-8 text-stone-500">Cargando…</p>;
  if (!business) return <CreateBusiness onCreated={(b) => { setBusiness(b); setTab("subir"); }} />;

  const msLeft = new Date(business.trial_ends_at).getTime() - now;
  const hoursLeft = Math.max(0, Math.ceil(msLeft / 36e5));
  const trialOver = msLeft <= 0;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-4">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">{business.name}</h1>
          <p className={`text-sm ${trialOver ? "text-red-700" : "text-stone-500"}`}>
            {trialOver ? "Tu prueba terminó. ¡Contanos qué te pareció!" : `Prueba gratis: te quedan ${hoursLeft >= 24 ? `${Math.ceil(hoursLeft / 24)} días` : `${hoursLeft} horas`}`}
          </p>
        </div>
        <button className="btn-ghost text-sm" onClick={async () => { await supabase().auth.signOut(); router.replace("/"); }}>Salir</button>
      </header>
      <nav className="sticky top-0 z-10 -mx-4 mb-5 flex gap-1 overflow-x-auto bg-stone-50/95 px-4 py-2 backdrop-blur">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${tab === t.id ? "bg-teal-700 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200"}`}>
            {t.label}
          </button>
        ))}
      </nav>
      {error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {!data ? <p className="text-stone-500">Cargando…</p> : (
        <>
          {tab === "platos" && <Dishes data={data} goTo={(t) => setTab(t as Tab)} />}
          {tab === "subir" && <Uploads businessId={business.id} data={data} reload={reload} goTo={(t) => setTab(t as Tab)} />}
          {tab === "insumos" && <Ingredients businessId={business.id} data={data} reload={reload} />}
          {tab === "recetas" && <Recipes businessId={business.id} data={data} reload={reload} />}
          {tab === "canales" && <Channels businessId={business.id} data={data} reload={reload} />}
          {tab === "opinion" && <Feedback businessId={business.id} />}
        </>
      )}
    </div>
  );
}

function CreateBusiness({ onCreated }: { onCreated: (b: Business) => void }) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [locations, setLocations] = useState(1);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    const { data, error } = await supabase().from("businesses")
      .insert({ name, city: city || null, locations_count: locations, phone: phone || null }).select().single();
    setBusy(false);
    if (error) { setErr(errMsg(error)); return; }
    onCreated(data as Business);
  }

  return (
    <main className="mx-auto max-w-md px-5 py-12">
      <h1 className="mb-2 text-3xl font-black">Contanos de tu negocio</h1>
      <p className="mb-6 text-stone-600">Son 4 datos y arrancás.</p>
      <form onSubmit={submit} className="card space-y-4 p-6">
        <div><label className="label">Nombre del negocio</label><input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><label className="label">Ciudad</label><input className="input" value={city} onChange={(e) => setCity(e.target.value)} /></div>
        <div><label className="label">¿Cuántos locales tenés?</label>
          <input className="input" type="number" min={1} value={locations} onChange={(e) => setLocations(Number(e.target.value) || 1)} /></div>
        <div><label className="label">WhatsApp (para avisarte cosas de la prueba)</label>
          <input className="input" type="tel" placeholder="11 5555 5555" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        {err && <p className="text-sm text-red-700">{err}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Creando…" : "Empezar"}</button>
      </form>
    </main>
  );
}
