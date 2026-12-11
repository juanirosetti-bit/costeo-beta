"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { errMsg } from "@/lib/format";

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    supabase().auth.getSession().then(({ data }) => { if (data.session) router.replace("/app"); });
  }, [router]);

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
      setMsg(m.includes("Invalid login") ? "Mail o contraseña incorrectos." : m);
    } finally { setBusy(false); }
  }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-10 px-5 py-10 md:flex-row md:items-center md:py-20">
      <section className="flex-1 space-y-5">
        <span className="inline-block rounded-full bg-teal-100 px-3 py-1 text-sm font-semibold text-teal-800">Beta gratis · 3 días</span>
        <h1 className="text-4xl font-black leading-tight md:text-5xl">¿Sabés cuánto ganás en cada plato <span className="text-teal-700">hoy</span>?</h1>
        <p className="text-lg text-stone-600">
          Subí una foto de tu carta y del ticket de tu proveedor. En minutos ves el costo real de cada plato
          y cuánto te queda en salón, take away, PedidosYa y Rappi.
        </p>
        <ul className="space-y-2 text-stone-700">
          <li>✅ Sin cargar planillas: la IA lee la carta y los tickets</li>
          <li>✅ Margen por canal, con la comisión de cada app</li>
          <li>✅ Precio sugerido para no perder plata con la inflación</li>
        </ul>
      </section>
      <section className="card w-full max-w-md p-6">
        <div className="mb-5 flex rounded-xl bg-stone-100 p-1 text-sm font-semibold">
          {(["signup", "login"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)}
              className={`flex-1 rounded-lg py-2 ${mode === m ? "bg-white shadow" : "text-stone-500"}`}>
              {m === "signup" ? "Probar gratis" : "Ya tengo cuenta"}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div><label className="label">Mail</label>
            <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div><label className="label">Contraseña</label>
            <input className="input" type="password" required minLength={6} autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          {msg && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{msg}</p>}
          <button className="btn w-full" disabled={busy}>{busy ? "Un segundo…" : mode === "signup" ? "Empezar la prueba" : "Entrar"}</button>
          <p className="text-center text-xs text-stone-500">Tus recetas son tuyas. No las compartimos con nadie.</p>
        </form>
      </section>
    </main>
  );
}
