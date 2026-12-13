"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen, Bike, Camera, Clock, LayoutDashboard, LogOut, MessageSquareHeart, Package, Store, UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { supabase, type Business } from "@/lib/supabase";
import { useBusinessData } from "@/lib/useBusinessData";
import { errMsg, money } from "@/lib/format";
import { continueTarget, transferInfo } from "@/lib/pay";
import { BRAND } from "@/lib/brand";
import { Logo } from "@/components/ui/Logo";
import Overview from "@/components/Overview";
import Dishes from "@/components/Dishes";
import Ingredients from "@/components/Ingredients";
import Recipes from "@/components/Recipes";
import Uploads from "@/components/Uploads";
import Channels from "@/components/Channels";
import Feedback from "@/components/Feedback";

const TABS: { id: string; label: string; short: string; icon: LucideIcon; title: string; sub: string }[] = [
  { id: "resumen", label: "Resumen", short: "Resumen", icon: LayoutDashboard, title: "Resumen", sub: "Cómo viene tu carta hoy" },
  { id: "platos", label: "Mis platos", short: "Platos", icon: UtensilsCrossed, title: "Mis platos", sub: "Costo, precio y lo que te queda, por canal" },
  { id: "subir", label: "Subir foto", short: "Subir", icon: Camera, title: "Subir foto", sub: "Tu carta o el ticket del proveedor" },
  { id: "insumos", label: "Insumos", short: "Insumos", icon: Package, title: "Insumos", sub: "Lo que comprás y a cuánto" },
  { id: "recetas", label: "Recetas", short: "Recetas", icon: BookOpen, title: "Recetas", sub: "Qué lleva cada plato y cada preparación" },
  { id: "canales", label: "Canales de venta", short: "Canales", icon: Bike, title: "Canales de venta", sub: "Comisiones de las apps y recargos" },
  { id: "opinion", label: "Tu opinión", short: "Opinión", icon: MessageSquareHeart, title: "Tu opinión", sub: "Ayudanos a mejorar la app" },
];
const MOBILE = ["resumen", "platos", "subir", "insumos", "recetas"];
type Tab = string;

export default function AppPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState<Business | null>(null);
  const [tab, setTab] = useState<Tab>("resumen");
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

  if (loading) return <Splash />;
  if (!business) return <CreateBusiness onCreated={(b) => { setBusiness(b); setTab("resumen"); }} />;

  const msLeft = new Date(business.trial_ends_at).getTime() - now;
  const hoursLeft = Math.max(0, Math.ceil(msLeft / 36e5));
  const trialOver = msLeft <= 0;
  const daysLeft = Math.min(3, Math.ceil((msLeft - 5 * 60e3) / 864e5));
  const trialShort = trialOver ? "Terminó" : hoursLeft >= 24 ? `${daysLeft} día${daysLeft === 1 ? "" : "s"}` : `${hoursLeft} h`;
  const pay = continueTarget(business);
  const transfer = transferInfo(business);
  const trialText = trialOver ? "Prueba terminada" : `${trialShort} de prueba`;
  const current = TABS.find((t) => t.id === tab) ?? TABS[0];
  const go = (t: string) => { setTab(t); window.scrollTo({ top: 0 }); };
  const signOut = async () => { await supabase().auth.signOut(); router.replace("/"); };

  return (
    <div className="min-h-screen md:pl-64">
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-forest px-4 py-5 text-white md:flex">
        <Logo dark className="px-2" />
        <div className="mt-6 flex items-center gap-3 rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-mint/15 text-mint"><Store className="h-4.5 w-4.5" /></div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{business.name}</p>
            <p className="truncate text-xs text-white/50">{business.city || "Tu local"}</p>
          </div>
        </div>
        <nav className="mt-6 flex flex-col gap-1">
          {TABS.map((t) => {
            const on = t.id === tab;
            return (
              <button key={t.id} onClick={() => go(t.id)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${on ? "bg-white text-forest" : "text-white/70 hover:bg-white/5 hover:text-white"}`}>
                <t.icon className={`h-[18px] w-[18px] ${on ? "text-brand" : ""}`} />{t.label}
              </button>
            );
          })}
        </nav>
        <div className="mt-auto space-y-3">
          <TrialCard over={trialOver} text={trialText} hoursLeft={hoursLeft} onFeedback={() => go("opinion")} pay={pay} />
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/60 hover:bg-white/5 hover:text-white">
            <LogOut className="h-4 w-4" /> Salir
          </button>
        </div>
      </aside>

      {/* Top bar (mobile) */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-canvas/90 px-4 py-3 backdrop-blur md:hidden">
        <Logo />
        <div className="flex items-center gap-0.5">
          <span className={`chip mr-1 ${trialOver ? "bg-rose-100 text-rose-800" : "bg-mint/20 text-forest"}`}><Clock className="h-3.5 w-3.5" />{trialShort}</span>
          <button className="btn-icon" onClick={() => go("canales")} aria-label="Canales"><Bike className="h-5 w-5" /></button>
          <button className="btn-icon" onClick={() => go("opinion")} aria-label="Tu opinión"><MessageSquareHeart className="h-5 w-5" /></button>
          <button className="btn-icon" onClick={signOut} aria-label="Salir"><LogOut className="h-5 w-5" /></button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-8">
        <div className="mb-6">
          <p className="text-sm font-medium text-muted md:hidden">{business.name}</p>
          <h1 className="text-2xl font-extrabold md:text-3xl">{current.title}</h1>
          <p className="text-sm text-muted">{current.sub}</p>
        </div>
        {(trialOver || hoursLeft < 24) && tab !== "opinion" && (
          <div className={`mb-5 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center ${trialOver ? "bg-forest text-white" : "border border-mint/50 bg-mint/10 text-ink"}`}>
            <MessageSquareHeart className={`hidden h-6 w-6 shrink-0 sm:block ${trialOver ? "text-mint" : "text-brand"}`} />
            <p className="min-w-0 flex-1 text-sm">
              <span className="font-semibold">{trialOver ? "Tu prueba terminó. ¿Seguimos?" : `Te quedan ${hoursLeft} h de prueba.`}</span>{" "}
              {money(BRAND.pricePerLocation)} por local al mes. Por transferencia, sin contrato.{!trialOver && " Tus platos y precios quedan guardados."}
              {transfer && <span className="mt-1 block">
                Transferí <b>{money(transfer.amount)}</b> al alias <b className="select-all">{transfer.alias}</b>{transfer.holder && <> (a nombre de {transfer.holder})</>}, con <b>{transfer.ref}</b> en el concepto, y mandanos el comprobante.
              </span>}
            </p>
            <div className="flex flex-wrap gap-2">
              {pay
                ? <a className={trialOver ? "btn-mint" : "btn"} target="_blank" rel="noreferrer" href={pay.href}>{pay.label}</a>
                : <button className={trialOver ? "btn-mint" : "btn"} onClick={() => go("opinion")}>Quiero seguir</button>}
              {trialOver && <button className="rounded-xl px-3 py-2 text-sm font-semibold text-white/80 hover:text-white" onClick={() => go("opinion")}>Contanos qué te pareció</button>}
            </div>
          </div>
        )}
        {error && <p className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        {!data ? <Skeleton /> : (
          <>
            {tab === "resumen" && <Overview businessId={business.id} data={data} goTo={go} reload={reload} />}
            {tab === "platos" && <Dishes data={data} goTo={go} />}
            {tab === "subir" && <Uploads businessId={business.id} data={data} reload={reload} goTo={go} />}
            {tab === "insumos" && <Ingredients businessId={business.id} data={data} reload={reload} />}
            {tab === "recetas" && <Recipes businessId={business.id} data={data} reload={reload} />}
            {tab === "canales" && <Channels businessId={business.id} data={data} reload={reload} />}
            {tab === "opinion" && <Feedback businessId={business.id} />}
          </>
        )}
      </main>

      {/* Bottom nav (mobile) */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-1.5 backdrop-blur md:hidden">
        {MOBILE.map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          const on = id === tab;
          if (id === "subir") return (
            <button key={id} onClick={() => go(id)} className="flex flex-col items-center">
              <span className="-mt-6 flex h-13 w-13 items-center justify-center rounded-2xl bg-forest text-mint shadow-lg shadow-forest/30 ring-4 ring-white">
                <t.icon className="h-6 w-6" />
              </span>
              <span className={`mt-0.5 text-[11px] font-semibold ${on ? "text-forest" : "text-muted"}`}>{t.short}</span>
            </button>
          );
          return (
            <button key={id} onClick={() => go(id)} className={`flex flex-col items-center gap-0.5 py-1 ${on ? "text-forest" : "text-muted"}`}>
              <t.icon className={`h-5 w-5 ${on ? "text-brand" : ""}`} />
              <span className="text-[11px] font-semibold">{t.short}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function TrialCard({ over, text, hoursLeft, onFeedback, pay }: { over: boolean; text: string; hoursLeft: number; onFeedback: () => void; pay: ReturnType<typeof continueTarget> }) {
  const pctLeft = Math.min(100, (hoursLeft / 72) * 100);
  return (
    <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
      <div className="flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-white/80"><Clock className="h-3.5 w-3.5 text-mint" />{text}</span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-white/10"><div className="h-1.5 rounded-full bg-mint" style={{ width: `${over ? 0 : pctLeft}%` }} /></div>
      {pay && <a href={pay.href} target="_blank" rel="noreferrer" className="mt-3 block w-full rounded-lg bg-mint py-1.5 text-center text-xs font-bold text-forest hover:brightness-95">{over ? "Seguir usándolo" : "Dejarlo andando"}</a>}
      <button onClick={onFeedback} className="mt-2 w-full rounded-lg bg-mint/15 py-1.5 text-xs font-semibold text-mint hover:bg-mint/25">
        {over ? "Contanos qué te pareció" : "Dejanos tu opinión"}
      </button>
    </div>
  );
}

function Splash() {
  return <div className="flex min-h-screen items-center justify-center"><div className="animate-pulse"><Logo /></div></div>;
}
function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="card h-28 animate-pulse bg-stone-100" />)}</div>
      <div className="card h-64 animate-pulse bg-stone-100" />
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
    <div className="min-h-screen bg-forest px-5 py-8">
      <div className="mx-auto max-w-md">
        <Logo dark />
        <div className="mt-10 rounded-3xl bg-white p-7 shadow-2xl shadow-black/30">
          <span className="chip bg-mint/20 text-forest">Paso 1 de 2</span>
          <h1 className="mt-3 text-2xl font-extrabold">Contanos de tu negocio</h1>
          <p className="mt-1 text-sm text-muted">Son 4 datos y arrancás. Después calculamos cuánto te queda por tu plato más vendido.</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div><label className="label">Nombre del negocio</label><input className="input" required placeholder="Ej: La Esquina Burgers" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="grid grid-cols-[1fr_120px] gap-3">
              <div><label className="label">Ciudad</label><input className="input" placeholder="Ej: Rosario" value={city} onChange={(e) => setCity(e.target.value)} /></div>
              <div><label className="label">Locales</label>
                <input className="input" type="number" min={1} value={locations} onChange={(e) => setLocations(Number(e.target.value) || 1)} /></div>
            </div>
            <div><label className="label">WhatsApp</label>
              <input className="input" type="tel" placeholder="11 5555 5555" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <p className="mt-1 text-xs text-muted">Solo para avisarte cosas de la prueba.</p></div>
            {err && <p className="text-sm text-rose-700">{err}</p>}
            <button className="btn w-full py-3" disabled={busy}>{busy ? "Creando…" : "Continuar"}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
