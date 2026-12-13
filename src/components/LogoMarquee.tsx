"use client";
import { useEffect, useRef, useState } from "react";
import {
  Beef, Beer, Bike, CakeSlice, ChefHat, Coffee, Croissant, Drumstick, Fish, Flame, IceCreamCone, Pizza,
  Salad, Sandwich, Soup, Store, Utensils, Wheat, type LucideIcon,
} from "lucide-react";
import type { StripData, StripLogo, StripRow } from "@/lib/logoStrip";

/** Tarjetas de muestra cuando una fila no tiene imágenes activas. */
const MUESTRAS: [string, LucideIcon][] = [
  ["Hamburgueserías", Beef], ["Pizzerías", Pizza], ["Sushi", Fish], ["Empanadas", Croissant], ["Dark kitchens", Bike],
  ["Cafeterías", Coffee], ["Heladerías", IceCreamCone], ["Rotiserías", Drumstick], ["Parrillas", Flame], ["Pastas", Wheat],
  ["Lomiterías", Sandwich], ["Comida saludable", Salad], ["Bodegones", Soup], ["Pastelerías", CakeSlice], ["Cervecerías", Beer],
  ["Milanesas", Utensils], ["Panaderías", Wheat], ["Cocina de autor", ChefHat], ["Pollerías", Drumstick], ["Locales de barrio", Store],
];
const TINTS = ["bg-amber-100 text-amber-700", "bg-rose-100 text-rose-700", "bg-sky-100 text-sky-700", "bg-mint/25 text-forest", "bg-violet-100 text-violet-700"];

/** Cantidad mínima de tarjetas por vuelta, para que nunca quede un hueco en pantallas anchas. */
const MIN_POR_VUELTA = 18;

type Card = { key: string; logo?: StripLogo; muestra?: { nombre: string; icon: LucideIcon; tint: string } };

export function LogoMarquee({ data }: { data: StripData }) {
  if (!data) return null;
  const filas = data.rows.filter((f) => f.logos.length || data.placeholdersWhenEmpty);
  if (!filas.length) return null;
  return (
    <section aria-label="Locales" className="border-b border-line bg-white py-7 md:py-8">
      <p className="mb-5 px-5 text-center text-xs font-bold uppercase tracking-[0.18em] text-muted md:mb-6">{data.title}</p>
      <div className="space-y-3 md:space-y-4">
        {filas.map((f, i) => <Row key={f.id} fila={f} offset={i * 10} />)}
      </div>
    </section>
  );
}

function Row({ fila, offset }: { fila: StripRow; offset: number }) {
  const base: Card[] = fila.logos.length
    ? fila.logos.map((l, i) => ({ key: `l${i}`, logo: l }))
    : MUESTRAS.slice(offset, offset + 10).map(([nombre, icon], i) => ({ key: `m${i}`, muestra: { nombre, icon, tint: TINTS[(i + offset) % TINTS.length] } }));

  // Una "vuelta" repite las tarjetas hasta llenar la pantalla; la pista tiene dos vueltas iguales
  // y se desplaza exactamente una vuelta (-50%), así el bucle no salta.
  const reps = Math.max(1, Math.ceil(MIN_POR_VUELTA / base.length));
  const vuelta = Array.from({ length: reps }, (_, r) => base.map((c) => ({ ...c, key: `${r}-${c.key}` }))).flat();

  const track = useRef<HTMLDivElement>(null);
  const [dur, setDur] = useState<number | null>(null);
  useEffect(() => {
    const el = track.current;
    if (!el || fila.speed <= 0) return;
    const measure = () => setDur(el.scrollWidth / 2 / fila.speed);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fila.speed, vuelta.length]);

  const moving = fila.speed > 0 && dur != null;
  return (
    <div className="marquee overflow-hidden">
      <div ref={track}
        className={`flex w-max ${moving ? "marquee-track" : ""}`}
        style={moving ? { animationDuration: `${dur}s`, animationDirection: fila.direction === "derecha" ? "reverse" : "normal" } : undefined}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex" aria-hidden={copy === 1}>
            {vuelta.map((c) => <Tile key={c.key} card={c} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

function Tile({ card }: { card: Card }) {
  const gray = card.logo ? card.logo.grayscale : true;
  const box = `mr-3 flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-line bg-white p-2.5 text-center transition duration-300 hover:shadow-md md:mr-4 md:h-28 md:w-28 md:gap-2 md:p-3 ${gray ? "opacity-60 grayscale hover:opacity-100 hover:grayscale-0" : ""}`;
  if (card.logo) {
    return (
      <div className={box} title={card.logo.alt}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card.logo.src} alt={card.logo.alt} loading="lazy" draggable={false} className="max-h-full max-w-full object-contain" />
      </div>
    );
  }
  const m = card.muestra!;
  return (
    <div className={box} title={m.nombre}>
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg md:h-11 md:w-11 md:rounded-xl ${m.tint}`}><m.icon className="h-4 w-4 md:h-5 md:w-5" /></span>
      <span className="text-[10px] font-bold leading-tight text-ink md:text-[11px]">Tu local acá</span>
      <span className="-mt-1 hidden text-[10px] leading-tight text-muted md:block">{m.nombre}</span>
    </div>
  );
}
