"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Bike, Camera, Check, FileText, Lock, ReceiptText, Sparkles, TrendingUp, TriangleAlert } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { errMsg } from "@/lib/format";
import { BRAND } from "@/lib/brand";
import { Logo } from "@/components/ui/Logo";

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    supabase().auth.getSession().then(({ data }) => { if (data.session) router.replace("/app"); });
  }, [router]);

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden bg-forest text-white">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-mint/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-52 -left-20 h-[420px] w-[420px] rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-6 md:pb-24">
          <header className="flex items-center justify-between">
            <Logo dark />
            <a href="#login" className="text-sm font-semibold text-white/80 hover:text-white">Ya tengo cuenta</a>
          </header>
          <div className="mt-12 grid items-center gap-12 md:mt-16 md:grid-cols-[1.1fr_.9fr]">
            <div>
              <span className="chip bg-white/10 text-mint ring-1 ring-white/15"><Sparkles className="h-3.5 w-3.5" /> Beta gratis por 3 días</span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] md:text-6xl">
                Sabé cuánto te deja <span className="text-mint">cada plato</span>, aunque los precios suban todas las semanas.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-white/75">
                Sacale una foto a tu carta y a los tickets de tus proveedores. {BRAND.name} calcula el costo real de cada plato
                y lo que te queda en el salón, en take away, en PedidosYa y en Rappi.
              </p>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
                {["Sin planillas", "Sin tarjeta", "Listo en 10 minutos"].map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-mint" />{t}</span>
                ))}
              </div>
            </div>
            <AuthCard />
          </div>
        </div>
      </section>

      {/* Product preview */}
      <section className="mx-auto -mt-2 max-w-6xl px-5 py-16">
        <div className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-brand">Lo que vas a ver</p>
            <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">Tu carta, plato por plato, con números claros.</h2>
            <p className="mt-4 text-muted">
              Las mismas métricas que usan las cadenas grandes de afuera (food cost, margen por canal, alertas de suba),
              en una pantalla simple pensada para el dueño del local.
            </p>
          </div>
          <MockDashboard />
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-5 pb-16">
        <div className="grid gap-4 md:grid-cols-3">
          <Feature icon={<Camera />} title="Cargás todo con fotos" text="La IA lee tu carta y arma cada plato con una receta estimada. Vos solo corregís." />
          <Feature icon={<ReceiptText />} title="Precios al día con el ticket" text="Subís la factura del proveedor y se actualiza el costo de todos los platos que usan ese insumo." />
          <Feature icon={<Bike />} title="Margen por canal" text="Ves cuánto te queda después de la comisión de cada app, y a cuánto conviene vender ahí." />
          <Feature icon={<TriangleAlert />} title="Alertas de platos en rojo" text="Te marcamos los platos que pasaron tu costo objetivo o que directamente te hacen perder plata." />
          <Feature icon={<TrendingUp />} title="Precio sugerido" text="Para cada plato y cada canal, el precio que mantiene tu margen con la inflación de este mes." />
          <Feature icon={<FileText />} title="Recetas y preparaciones" text="Salsas, masas y bases como sub-recetas: cambiás un precio y se recalcula todo." />
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted">
          <Logo />
          <span className="inline-flex items-center gap-1.5"><Lock className="h-4 w-4" /> Tus recetas son tuyas. No las compartimos con nadie.</span>
        </div>
      </footer>
    </div>
  );
}

function AuthCard() {
  const router = useRouter();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => { if (location.hash === "#login") { setMode("login"); setMsg(null); document.getElementById("entrar")?.scrollIntoView({ behavior: "smooth" }); } };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const auth = supabase().auth;
      if (mode === "signup") {
        const { data, error } = await auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) { setMsg("Te mandamos un mail para confirmar tu cuenta. Abrilo y volvé a entrar."); return; }
      } else {
        const { error } = await auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      router.replace("/app");
    } catch (err) {
      const m = errMsg(err);
      setMsg(m.includes("Invalid login") ? "Mail o contraseña incorrectos." : m.includes("already registered") ? "Ese mail ya tiene cuenta. Tocá \"Ya tengo cuenta\"." : m);
    } finally { setBusy(false); }
  }

  return (
    <div id="entrar" className="rounded-3xl bg-white p-6 text-ink shadow-2xl shadow-black/30 md:p-7">
      <h2 className="text-xl font-extrabold">{mode === "signup" ? "Empezá tu prueba gratis" : "Entrá a tu cuenta"}</h2>
      <p className="mt-1 text-sm text-muted">{mode === "signup" ? "3 días completos, sin tarjeta." : "Seguí donde lo dejaste."}</p>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <div><label className="label">Mail</label>
          <input className="input" type="email" required autoComplete="email" placeholder="vos@tulocal.com" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label">Contraseña</label>
          <input className="input" type="password" required minLength={6} placeholder="Mínimo 6 caracteres" autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {msg && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{msg}</p>}
        <button className="btn w-full py-3" disabled={busy}>
          {busy ? "Un segundo…" : mode === "signup" ? <>Empezar gratis <ArrowRight className="h-4 w-4" /></> : "Entrar"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        {mode === "signup" ? "¿Ya tenés cuenta? " : "¿Primera vez? "}
        <button className="font-semibold text-brand hover:underline" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setMsg(null); }}>
          {mode === "signup" ? "Entrá" : "Probá gratis"}
        </button>
      </p>
    </div>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="card transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-mint [&>svg]:h-5 [&>svg]:w-5">{icon}</div>
      <h3 className="font-bold">{title}</h3>
      <p className="mt-1.5 text-sm text-muted">{text}</p>
    </div>
  );
}

function MockDashboard() {
  const rows = [
    { n: "Hamburguesa doble", c: 28, p: "$4.180" },
    { n: "Milanesa napolitana", c: 34, p: "$3.020" },
    { n: "Papas con cheddar", c: 22, p: "$2.610" },
    { n: "Lomito completo", c: 41, p: "$1.950" },
  ];
  return (
    <div className="card rotate-[0.5deg] p-0 shadow-xl shadow-forest/10">
      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-t-2xl bg-line">
        {[["Food cost", "31%", "objetivo 30%"], ["Platos en rojo", "2", "de 18"], ["Te queda (prom.)", "$2.940", "por plato"]].map(([l, v, h]) => (
          <div key={l} className="bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{l}</p>
            <p className="tabular mt-1 font-display text-2xl font-extrabold">{v}</p>
            <p className="text-xs text-muted">{h}</p>
          </div>
        ))}
      </div>
      <div className="space-y-3 p-5">
        {rows.map((r) => (
          <div key={r.n} className="flex items-center gap-3 text-sm">
            <span className="w-40 truncate font-medium">{r.n}</span>
            <div className="relative h-2 flex-1 rounded-full bg-stone-100">
              <div className={`h-2 rounded-full ${r.c > 30 ? (r.c > 38 ? "bg-rose-500" : "bg-amber-400") : "bg-brand"}`} style={{ width: `${r.c * 2}%` }} />
              <div className="absolute -top-1 h-4 w-0.5 bg-ink/40" style={{ left: "60%" }} />
            </div>
            <span className="tabular w-10 text-right font-semibold">{r.c}%</span>
            <span className="tabular w-16 text-right text-muted">{r.p}</span>
          </div>
        ))}
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
          <TriangleAlert className="h-4 w-4" /> El tomate subió 18%. Afecta a 6 platos.
        </div>
      </div>
    </div>
  );
}
