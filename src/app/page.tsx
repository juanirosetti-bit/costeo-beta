"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight, Beef, BookOpenText, Camera, ChartLine, Layers, Lightbulb, ReceiptText, Scale, ScanLine, Sheet, X, Beer, Bike, CakeSlice, Check, ChefHat, ChevronDown, Coffee, Croissant, Drumstick, Fish, Flame, IceCreamCone, Lock, Pizza,
  Salad, Sandwich, Soup, Store, TrendingUp, Utensils, Wheat, type LucideIcon,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { errMsg } from "@/lib/format";
import { BRAND } from "@/lib/brand";
import { Logo } from "@/components/ui/Logo";

const ars = (n: number) => (n < 0 ? "-$" : "$") + Math.round(Math.abs(n)).toLocaleString("es-AR");

const QUOTES: { q: string; who: string; place: string; src: string; url: string; icon: LucideIcon }[] = [
  { q: "Terminás trabajando al costo.", who: "Dueño de una pizzería", place: "Rosario, sobre las promos de las apps", src: "La Capital",
    url: "https://www.lacapital.com.ar/la-ciudad/apps-delivery-las-promociones-ponen-alerta-los-comerciantes-n10160252.html", icon: Pizza },
  { q: "De cada 10 millones de pesos de facturación, ellos se llevaban entre 4,5 y cinco millones.", who: "Cámara de hamburgueserías", place: "Rosario, sobre PedidosYa", src: "Letra P",
    url: "https://www.letrap.com.ar/economia/rosario-pedidosya-se-queda-el-35-la-recaudacion-y-desata-una-guerra-los-gastronomicos-n5423159", icon: Beef },
  { q: "La rentabilidad histórica del 20% o 25% quedó en el tiempo.", who: "Asociación gastronómica", place: "Rosario, sobre los márgenes de hoy", src: "La Capital",
    url: "https://www.lacapital.com.ar/negocios/gastronomia-rosarina-modo-supervivencia-menos-rentabilidad-mas-costos-y-una-receta-no-cerrar-n10270966.html", icon: Store },
];

/** Rubros para los que sirve: cinta que gira en bucle. */
const RUBROS: [string, LucideIcon][] = [
  ["Hamburgueserías", Beef], ["Pizzerías", Pizza], ["Sushi", Fish], ["Empanadas", Croissant], ["Dark kitchens", Bike],
  ["Cafeterías", Coffee], ["Heladerías", IceCreamCone], ["Rotiserías", Drumstick], ["Parrillas", Flame], ["Pastas", Wheat],
  ["Lomiterías", Sandwich], ["Comida saludable", Salad], ["Bodegones", Soup], ["Pastelerías", CakeSlice], ["Cervecerías", Beer],
  ["Milanesas", Utensils], ["Panaderías", Wheat], ["Cocina de autor", ChefHat], ["Pollerías", Drumstick], ["Locales de barrio", Store],
];

/** Planilla vs app: solo cosas que la app hace hoy. */
const VERSUS: { k: string; icon: LucideIcon; sheet: string; app: string }[] = [
  { k: "Cargar la carta", icon: BookOpenText, sheet: "Plato por plato, a mano. Se te va una tarde entera.", app: "Le sacás una foto a la carta y armamos cada plato con sus gramos. Vos corregís lo que no cierre." },
  { k: "Cuando sube un proveedor", icon: ReceiptText, sheet: "Buscás cada insumo, cambiás el precio y rezás que las fórmulas sigan bien.", app: "Foto del ticket, la factura o la lista de precios del WhatsApp. Se actualizan todos los platos." },
  { k: "Salsas, masas y medallones", icon: Layers, sheet: "Una celda mal copiada y se descuadra toda la hoja.", app: "Cambia el precio de la salsa y se recalcula cada plato que la usa." },
  { k: "Merma", icon: Scale, sheet: "Casi nadie la carga, y el costo te da más bajo de lo que es.", app: "La cargás una vez por insumo y ya viene restada en cada plato." },
  { k: "Las apps de delivery", icon: Bike, sheet: "Una columna por app, si te acordás de la promo y del packaging.", app: "Comisión, promo, impuestos y packaging de cada canal, plato por plato, en pesos." },
  { k: "Qué subió", icon: ChartLine, sheet: "Pisás el precio viejo y perdés la historia.", app: "Guardamos cada precio y te mostramos qué subió y en cuántos platos pega." },
  { k: "Qué hacer", icon: Lightbulb, sheet: "Te da un número. La decisión es tuya y a ojo.", app: "Te dice cuánto subir y en qué canal, o qué sacar de la promo." },
];

/**
 * Tarjetas de la cinta. Para poner una imagen: subila a public/logos/ y poné
 * src: "/logos/archivo.png". Sin src se muestra la tarjeta de muestra "Tu local acá".
 */
type LogoItem = { name: string; src?: string; icon: LucideIcon; tint: string };
const TINTS = ["bg-amber-100 text-amber-700", "bg-rose-100 text-rose-700", "bg-sky-100 text-sky-700", "bg-mint/25 text-forest", "bg-violet-100 text-violet-700"];
const LOGOS: LogoItem[] = RUBROS.map(([name, icon], i) => ({ name, icon, tint: TINTS[i % TINTS.length] }));

function LogoRow({ items, reverse = false }: { items: LogoItem[]; reverse?: boolean }) {
  return (
    <div className="marquee overflow-hidden">
      <div className={`marquee-track flex w-max ${reverse ? "marquee-reverse" : ""}`}>
        {[...items, ...items].map((l, i) => (
          <div key={i} aria-hidden={i >= items.length} title={l.name}
            className="mr-4 flex h-28 w-28 shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-white p-3 text-center opacity-60 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0 hover:shadow-md">
            {l.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={l.src} alt={l.name} className="max-h-16 w-auto object-contain" />
            ) : (
              <>
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${l.tint}`}><l.icon className="h-5 w-5" /></span>
                <span className="text-[11px] font-bold leading-tight text-ink">Tu local acá</span>
                <span className="-mt-1.5 text-[10px] leading-tight text-muted">{l.name}</span>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const TICKET_ROWS = [
  { n: "Doble cheddar", b: 2410, a: 1240 },
  { n: "Triple bacon", b: 1980, a: 310 },
  { n: "Combo 2 simples", b: 1150, a: -420 },
  { n: "Papas con cheddar", b: 1720, a: 1560 },
];

const CHANNELS = [
  { n: "Salón", v: 14900 * 0.95 - 5200 },
  { n: "Take away", v: 14900 * 0.95 - 650 - 5200 },
  { n: "Tu WhatsApp", v: 14900 * 0.93 - 650 - 5200 },
  { n: "PedidosYa", v: 14900 * 0.65 - 650 - 5200 },
];

const ACTIONS = [
  { t: "Subí $1.200 solo en la app", d: "En el salón dejás el precio como está. Lo ajustás solo donde la comisión te come el margen." },
  { t: "Sacá este combo de la promo", d: "Si la promo te deja trabajando al costo, te lo marcamos para que decidas con el número adelante." },
  { t: "Achicá la porción o cambiá el insumo", d: "Probás 20 g menos de carne u otro queso y ves al instante cuánto recuperás por pedido." },
];

const FAQS = [
  { q: "¿No me alcanza con una planilla?", a: `Una planilla te da el número del día que la armaste. Cuando sube la carne tenés que acordarte de cambiarla, revisar cada fórmula y cada preparación, y hacer la cuenta de cada app. ${BRAND.name} lo hace solo con la foto del ticket, te avisa qué platos se pusieron en rojo y te dice qué hacer con cada uno.` },
  { q: "¿Y si mis porciones son otras?", a: "Te mostramos los gramos de cada plato desde el principio y los cambiás con un toque. Todo se recalcula al instante." },
  { q: "Ya uso Fudo, Maxirest o Datalive. ¿Tengo que cambiar de sistema?", a: `No. ${BRAND.name} no es un sistema de caja: se usa al lado del que ya tenés y te dice cuánto te deja cada plato en cada canal.` },
  { q: "Tengo varios locales, ¿sirve?", a: "Sí. Está pensado para cadenas de 2 a 10 locales que venden en el salón, por WhatsApp y en las apps." },
  { q: "¿Qué hacen con mis datos?", a: "Nada. Tus recetas y tus costos son tuyos y no los compartimos con nadie." },
];

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    supabase().auth.getSession().then(({ data }) => { if (data.session) router.replace("/app"); });
  }, [router]);

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden bg-forest text-white">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-mint/15 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-6 md:pb-24">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <Logo dark />
            <nav className="flex items-center gap-4 text-sm font-semibold md:gap-6">
              <a href="#como" className="hidden text-white/80 hover:text-white sm:inline">Cómo funciona</a>
              <a href="#login" className="text-white/80 hover:text-white">Ya tengo cuenta</a>
              <a href="#probar" className="btn-mint">Probalo con mis platos</a>
            </nav>
          </header>
          <div className="mt-12 grid items-start gap-10 md:mt-16 md:grid-cols-[1fr_1fr] md:gap-12">
            <div>
              <span className="chip bg-white/10 text-mint ring-1 ring-white/15">Para locales y cadenas que venden por delivery</span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] md:text-[54px]">
                Le sacás una foto a la factura. <span className="text-mint">Te decimos qué platos te hacen perder plata.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-white/75">
                Toda tu carta con lo que te queda por pedido en el salón, en tu WhatsApp, en PedidosYa y en Rappi.
                Se actualiza sola cada vez que cambia un precio. Sin planillas.
              </p>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
                {["Tu carta cargada con una foto", "Comisión, promo e impuestos ya restados", "3 días gratis, sin tarjeta"].map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-mint" />{t}</span>
                ))}
              </div>
            </div>
            <HeroDemo />
          </div>
        </div>
      </section>

      {/* Cinta de locales: dos filas en bucle */}
      <section aria-label="Locales" className="border-b border-line bg-white py-8">
        <p className="mb-6 text-center text-xs font-bold uppercase tracking-[0.18em] text-muted">Pensado para locales como el tuyo</p>
        <div className="space-y-4">
          <LogoRow items={LOGOS.slice(0, 10)} />
          <LogoRow items={LOGOS.slice(10)} reverse />
        </div>
      </section>

      {/* Planilla vs app */}
      <section className="mx-auto max-w-6xl px-5 pt-16">
        <p className="text-sm font-bold uppercase tracking-wider text-brand">No es otra planilla</p>
        <h2 className="mt-2 max-w-3xl text-3xl font-extrabold md:text-4xl">La planilla te sirve el día que la armás. {BRAND.name} sigue funcionando cuando cambian los precios.</h2>
        <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="hidden grid-cols-[1fr_1.1fr_1.3fr] bg-canvas text-xs font-bold uppercase tracking-wider text-muted md:grid">
            <span className="px-5 py-3"></span>
            <span className="flex items-center gap-2 px-5 py-3"><Sheet className="h-4 w-4" />Con una planilla</span>
            <span className="flex items-center gap-2 px-5 py-3 text-brand"><Check className="h-4 w-4" />Con {BRAND.name}</span>
          </div>
          {VERSUS.map((r) => (
            <div key={r.k} className="grid gap-2 border-t border-line px-5 py-4 first:border-t-0 md:grid-cols-[1fr_1.1fr_1.3fr] md:gap-0 md:px-0 md:py-0 md:first:border-t">
              <span className="flex items-center gap-3 font-bold md:px-5 md:py-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest text-mint"><r.icon className="h-4 w-4" /></span>{r.k}</span>
              <span className="flex items-start gap-2 text-sm text-muted md:px-5 md:py-4"><X className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />{r.sheet}</span>
              <span className="flex items-start gap-2 text-sm font-medium md:bg-mint/10 md:px-5 md:py-4"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{r.app}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Frases */}
      <section className="mx-auto max-w-6xl px-5 pt-14">
        <p className="text-sm font-bold uppercase tracking-wider text-brand">Lo que dicen los dueños en los medios</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {QUOTES.map((x) => (
            <figure key={x.q} className="card flex flex-col p-6">
              <blockquote className="flex-1 font-display text-lg font-bold leading-snug">&ldquo;{x.q}&rdquo;</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest text-mint"><x.icon className="h-5 w-5" /></span>
                <span className="min-w-0 text-sm">
                  <span className="block font-semibold">{x.who}</span>
                  <span className="block text-muted">{x.place} · <a href={x.url} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-2 hover:text-ink">{x.src}</a></span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Ticket */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[.9fr_1.1fr]">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-brand">Cuando sube un proveedor</p>
          <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">Sacale una foto al ticket. Te decimos qué platos pasaron a rojo.</h2>
          <p className="mt-4 text-muted">La carne subió más que la inflación este año. No hace falta revisar la carta entera: subís el ticket, la factura o la captura de la lista de precios del WhatsApp, y ves dónde se te fue el margen, en cada canal.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-[.8fr_1.2fr]">
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-5 font-mono text-[13px] leading-7 text-stone-700">
            <p className="text-center font-bold">FRIGORÍFICO DEL SUR</p>
            {[["Picada 10 kg", "$118.000"], ["Cheddar 3 kg", "$39.600"], ["Panceta 2 kg", "$27.800"]].map(([a, b]) => (
              <p key={a} className="flex justify-between gap-2"><span>{a}</span><span>{b}</span></p>
            ))}
            <p className="mt-2 flex justify-between border-t border-dashed border-stone-300 pt-2 font-bold"><span>TOTAL</span><span>$185.400</span></p>
            <p className="mt-2 text-center font-sans text-xs text-muted">Ejemplo ilustrativo</p>
          </div>
          <div className="card">
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-semibold text-amber-900">
              <TrendingUp className="h-4 w-4 shrink-0" />La carne subió 20%. 3 platos en rojo en PedidosYa.
            </div>
            <ul className="mt-1 divide-y divide-line">
              {TICKET_ROWS.map((r) => (
                <li key={r.n} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="font-medium">{r.n}</span>
                  <span className="tabular flex items-center gap-3">
                    <span className="text-stone-400 line-through">{ars(r.b)}</span>
                    <span className={`font-extrabold ${r.a < 0 ? "text-rose-700" : r.a < 1000 ? "text-amber-700" : "text-brand"}`}>{ars(r.a)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted">Lo que te queda por pedido en PedidosYa, antes y después del ticket.</p>
          </div>
        </div>
      </section>

      {/* Canales */}
      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2">
          <div className="rounded-2xl bg-canvas p-6 md:order-1">
            <p className="mb-4 text-sm font-bold">Hamburguesa doble con papas: te queda por pedido</p>
            {CHANNELS.map((c) => (
              <div key={c.n} className="mb-3 grid grid-cols-[100px_1fr_70px] items-center gap-3 text-sm">
                <span className="font-semibold">{c.n}</span>
                <div className="h-6 rounded-lg bg-line"><div className={`h-6 rounded-lg ${c.v < 3500 ? "bg-amber-400" : "bg-brand"}`} style={{ width: `${(c.v / CHANNELS[0].v) * 100}%` }} /></div>
                <span className="tabular text-right font-extrabold">{ars(c.v)}</span>
              </div>
            ))}
            <p className="mt-2 text-xs text-muted">Ejemplo ilustrativo: precio $14.900, ingredientes $5.200.</p>
          </div>
          <div className="md:order-2">
            <p className="text-sm font-bold uppercase tracking-wider text-brand">El mismo plato, cuatro números</p>
            <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">Vendés la misma hamburguesa. No te deja lo mismo en todos lados.</h2>
            <p className="mt-4 text-muted">Ves lo que te queda por canal, en pesos, para cada plato de tu carta. Así sabés qué empujar por tu WhatsApp y qué conviene cortar en las apps.</p>
          </div>
        </div>
      </section>

      {/* Qué hacer */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <p className="text-sm font-bold uppercase tracking-wider text-brand">No solo el problema</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-extrabold md:text-4xl">Te decimos qué hacer con cada plato que te deja poco.</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {ACTIONS.map((a, i) => (
            <div key={a.t} className="card p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-forest font-display font-extrabold text-mint">{i + 1}</span>
              <h3 className="mt-4 text-lg font-bold">{a.t}</h3>
              <p className="mt-1.5 text-sm text-muted">{a.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Calculadora */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 md:grid-cols-[.9fr_1.1fr]">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-brand">Probalo ahora</p>
          <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">Hacé la cuenta con tu plato más vendido.</h2>
          <p className="mt-4 text-muted">Esto es un plato y un canal. Adentro de {BRAND.name} lo ves para toda tu carta, en todos tus canales, y se recalcula solo cada vez que subís un ticket.</p>
        </div>
        <div className="rounded-3xl bg-forest p-3 md:p-4"><Calculator /></div>
      </section>

      {/* Cómo funciona */}
      <section id="como" className="mx-auto max-w-6xl px-5 pb-16">
        <div className="rounded-3xl bg-forest p-8 text-white md:p-10">
          <h2 className="text-3xl font-extrabold">Cómo funciona</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {[
              ["Paso 1 · 2 minutos", "Elegís tu plato más vendido y ponés su precio.", "Te cargamos una receta típica con los gramos. Ponés el precio de 3 o 4 insumos y ya ves cuánto te queda."],
              ["Paso 2 · 5 minutos", "Subís la foto de tu carta.", "Armamos cada plato con sus gramos. Vos los corregís con un toque."],
              ["Paso 3 · cada semana", "Mandás la foto del ticket cuando cambia un precio.", "Te avisamos qué platos pasaron a rojo y en qué canal."],
            ].map(([k, t, d]) => (
              <div key={k}>
                <p className="text-sm font-bold text-mint">{k}</p>
                <p className="mt-1.5 text-lg font-bold">{t}</p>
                <p className="mt-1 text-sm text-white/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 pb-16">
        <h2 className="text-3xl font-extrabold">Preguntas que nos hacen</h2>
        <div className="mt-5 space-y-3">
          {FAQS.map((f) => (
            <details key={f.q} className="card group p-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-bold">
                {f.q}<ChevronDown className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-180" />
              </summary>
              <p className="px-5 pb-4 text-sm text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA + registro */}
      <section id="probar" className="mx-auto max-w-6xl scroll-mt-6 px-5 pb-16">
        <div className="grid items-center gap-8 rounded-3xl bg-mint p-6 md:grid-cols-[1.1fr_.9fr] md:p-10">
          <div className="text-forest">
            <h2 className="text-3xl font-extrabold md:text-4xl">Probalo con tus platos. 3 días gratis, sin tarjeta.</h2>
            <p className="mt-3 text-forest/80">En 2 minutos ves cuánto te queda por tu plato más vendido. Después, {ars(BRAND.pricePerLocation)} por local al mes si te sirve. Si no, no pagás nada.</p>
            <ul className="mt-5 space-y-2 text-sm font-semibold">
              {["Receta típica de tu rubro con los gramos ya cargados", "Comisión, impuestos y packaging ya restados", "Foto del ticket o de la lista de precios para actualizar"].map((t) => (
                <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4" />{t}</li>
              ))}
            </ul>
          </div>
          <AuthCard />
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

function Calculator() {
  const [v, setV] = useState({ price: "14900", cost: "5200", fee: "30", promo: "20", pack: "650", tax: "5" });
  const n = (k: keyof typeof v) => Math.max(0, Number(v[k]) || 0);
  const r = (() => {
    const price = n("price");
    const calc = (promo: number) => {
      const sold = price * (1 - promo / 100);
      const com = (sold * n("fee")) / 100, tx = (sold * n("tax")) / 100;
      return { sold, com, tx, left: sold - com - tx - n("pack") - n("cost") };
    };
    const now = calc(n("promo")), noPromo = calc(0);
    const total = price || 1;
    const parts = [
      { l: "Ingredientes", v: n("cost"), c: "bg-stone-400" },
      { l: "Comisión", v: now.com, c: "bg-amber-400" },
      { l: "Promo", v: price - now.sold, c: "bg-rose-500" },
      { l: "Impuestos", v: now.tx, c: "bg-indigo-400" },
      { l: "Packaging", v: n("pack"), c: "bg-yellow-700/50" },
      { l: "Te queda", v: Math.max(0, now.left), c: "bg-brand" },
    ].map((p) => ({ ...p, w: Math.max(0, Math.min(100, (p.v / total) * 100)) }));
    return { now, noPromo, parts, price };
  })();
  const loss = r.now.left < 0, thin = !loss && r.now.left < r.price * 0.15;
  const field = (k: keyof typeof v, label: string) => (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input tabular text-base font-semibold" type="number" min={0} inputMode="numeric" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
    </label>
  );
  return (
    <div className="rounded-3xl bg-white p-5 text-ink shadow-2xl shadow-black/30 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-extrabold">Calculadora de un pedido</h2>
        <span className="text-xs text-muted">Cambiá los números por los tuyos</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {field("price", "Precio en la app $")}
        {field("cost", "Ingredientes $")}
        {field("fee", "Comisión de la app %")}
        {field("promo", "Descuento de la promo %")}
        {field("pack", "Packaging y bolsa $")}
        {field("tax", "Impuestos y cobro %")}
      </div>
      <div className={`mt-4 rounded-2xl p-4 ${loss ? "bg-rose-50" : thin ? "bg-amber-50" : "bg-emerald-50"}`}>
        <p className="text-sm font-semibold text-stone-700">{loss ? "Con esta promo perdés por pedido" : "Te quedan por pedido"}</p>
        <p className={`tabular font-display text-4xl font-extrabold ${loss ? "text-rose-700" : thin ? "text-amber-800" : "text-forest"}`}>{ars(r.now.left)}</p>
        <div className="mt-3 flex h-3.5 overflow-hidden rounded-full bg-line">
          {r.parts.map((p) => <div key={p.l} className={p.c} style={{ width: `${p.w}%` }} />)}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-700">
          {r.parts.map((p) => <span key={p.l} className="tabular inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${p.c}`} />{p.l} {ars(p.v)}</span>)}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-line p-3"><p className="text-xs font-semibold text-muted">Sin la promo te quedarían</p><p className="tabular text-lg font-extrabold">{ars(r.noPromo.left)}</p></div>
        <div className="rounded-xl border border-line p-3"><p className="text-xs font-semibold text-muted">En un mes (600 pedidos)</p><p className={`tabular text-lg font-extrabold ${loss ? "text-rose-700" : ""}`}>{ars(r.now.left * 600)}</p></div>
      </div>
      <a href="#probar" className="btn mt-4 w-full py-3">Hacé esta cuenta con toda tu carta <ArrowRight className="h-4 w-4" /></a>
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
    <div id="entrar" className="scroll-mt-6 rounded-3xl bg-white p-6 text-ink shadow-xl shadow-forest/20 md:p-7">
      <h2 className="text-xl font-extrabold">{mode === "signup" ? "Empezá tu prueba gratis" : "Entrá a tu cuenta"}</h2>
      <p className="mt-1 text-sm text-muted">{mode === "signup" ? "3 días completos, sin tarjeta. Tu primer número en 2 minutos." : "Seguí donde lo dejaste."}</p>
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

/** Demo del producto en el hero: foto del ticket, precios leídos, platos recalculados y qué hacer. */
const DEMO_STEPS = ["Foto", "Precios", "Platos", "Qué hacer"] as const;

function HeroDemo() {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setStep((s) => (s + 1) % DEMO_STEPS.length), 3600);
    return () => clearInterval(t);
  }, [paused]);

  return (
    <div className="card p-5 text-ink shadow-2xl md:p-6" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-lg font-extrabold">Así se ve por dentro</p>
        <span className="text-xs text-muted">Ejemplo ilustrativo</span>
      </div>
      <div role="tablist" className="mt-4 grid grid-cols-4 gap-1.5">
        {DEMO_STEPS.map((l, i) => (
          <button key={l} role="tab" aria-selected={step === i} onClick={() => { setStep(i); setPaused(true); }}
            className={`rounded-lg px-2 py-2 text-xs font-bold transition ${step === i ? "bg-forest text-mint" : "bg-canvas text-muted hover:text-ink"}`}>
            <span className="tabular mr-1 opacity-60">{i + 1}</span>{l}
          </button>
        ))}
      </div>
      <div className="mt-4 min-h-[300px]">
        {step === 0 && (
          <div key="0" className="demo-in grid min-h-[300px] content-center items-center gap-4 sm:grid-cols-[1fr_1fr]">
            <div className="relative overflow-hidden rounded-xl border border-dashed border-stone-300 bg-white p-4 font-mono text-[12px] leading-6 text-stone-700">
              <div className="demo-scan pointer-events-none absolute inset-x-0 h-10 bg-gradient-to-b from-mint/0 via-mint/40 to-mint/0" />
              <p className="text-center font-bold">FRIGORÍFICO DEL SUR</p>
              {[["Picada 10 kg", "$118.000"], ["Cheddar 3 kg", "$39.600"], ["Panceta 2 kg", "$27.800"]].map(([a, b]) => (
                <p key={a} className="flex justify-between gap-2"><span>{a}</span><span>{b}</span></p>
              ))}
              <p className="mt-1 flex justify-between border-t border-dashed border-stone-300 pt-1 font-bold"><span>TOTAL</span><span>$185.400</span></p>
            </div>
            <div className="flex flex-col justify-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-mint"><Camera className="h-6 w-6" /></span>
              <p className="text-lg font-bold leading-snug">Le sacás una foto al ticket.</p>
              <p className="text-sm text-muted">También sirve la factura, el remito o la captura de la lista de precios que te manda el proveedor por WhatsApp.</p>
            </div>
          </div>
        )}
        {step === 1 && (
          <div key="1" className="demo-in">
            <p className="flex items-center gap-2 text-sm font-bold"><ScanLine className="h-4 w-4 text-brand" />Leímos 3 precios. Revisalos y confirmá.</p>
            <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
              {[["Carne picada", "$9.800", "$11.800", "+20%"], ["Cheddar", "$12.200", "$13.200", "+8%"], ["Panceta", "$13.900", "$13.900", "igual"]].map(([n, a, b, d]) => (
                <li key={n} className="flex items-center justify-between gap-2 px-4 py-3 text-sm">
                  <span className="font-semibold">{n} <span className="font-normal text-muted">/ kg</span></span>
                  <span className="tabular flex items-center gap-3">
                    <span className="text-stone-400 line-through">{a}</span><span className="font-bold">{b}</span>
                    <span className={`chip ${d === "igual" ? "bg-canvas text-muted" : "bg-amber-50 text-amber-800"}`}>{d}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted">Guardamos cada precio. Después ves qué subió, cuánto y en cuántos platos pega.</p>
          </div>
        )}
        {step === 2 && (
          <div key="2" className="demo-in">
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-semibold text-amber-900">
              <TrendingUp className="h-4 w-4 shrink-0" />24 platos recalculados. 3 en rojo en PedidosYa.
            </div>
            <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-x-4 px-1 text-[11px] font-bold uppercase tracking-wider text-muted">
              <span>Te queda por pedido</span><span className="text-right">Salón</span><span className="w-16 text-right">PedidosYa</span>
            </div>
            <ul className="mt-1 divide-y divide-line">
              {TICKET_ROWS.map((r, i) => (
                <li key={r.n} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 px-1 py-2.5 text-sm">
                  <span className="font-medium">{r.n}</span>
                  <span className="tabular text-right font-semibold text-brand">{ars([5900, 4700, 3100, 3800][i])}</span>
                  <span className={`tabular w-16 text-right font-extrabold ${r.a < 0 ? "text-rose-700" : r.a < 1000 ? "text-amber-700" : "text-brand"}`}>{ars(r.a)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-muted">Comisión, promo, impuestos y packaging de cada canal, ya restados.</p>
          </div>
        )}
        {step === 3 && (
          <div key="3" className="demo-in space-y-3">
            {[
              { n: "Combo 2 simples", t: "Cobralo al menos $13.400 en PedidosYa", d: "Hoy pierde $420 por pedido con la promo.", bad: true },
              { n: "Triple bacon", t: "Subí $1.600 solo en PedidosYa", d: "En el salón te deja bien. No lo toques ahí.", bad: false },
              { n: "Doble cheddar", t: "Probá 20 g menos de carne", d: "La carne es el 54% del costo. Recuperás $240 por pedido.", bad: false },
            ].map((a) => (
              <div key={a.n} className="flex gap-3 rounded-xl border border-line p-3.5">
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${a.bad ? "bg-rose-50 text-rose-700" : "bg-mint/20 text-forest"}`}><Lightbulb className="h-4 w-4" /></span>
                <div className="min-w-0 text-sm">
                  <p className="text-xs font-semibold text-muted">{a.n}</p>
                  <p className="font-bold">{a.t}</p>
                  <p className="text-muted">{a.d}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <a href="#probar" className="btn mt-2 w-full py-3">Probalo con tu carta <ArrowRight className="h-4 w-4" /></a>
    </div>
  );
}
