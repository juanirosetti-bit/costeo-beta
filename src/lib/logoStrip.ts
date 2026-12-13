// Solo servidor: lee archivos del disco al construir la página.
import { readdirSync } from "node:fs";
import path from "node:path";
import { LOGOS_CONFIG } from "@/config/logos.config";
import { LOGOS_DEMO_CONFIG } from "@/config/logos.demo.config";
import type { FilaId, LogoItem, LogosConfig } from "@/config/logos.types";

export type StripLogo = { src: string; alt: string; grayscale: boolean };
export type StripRow = { id: FilaId; logos: StripLogo[]; speed: number; direction: "izquierda" | "derecha" };
export type StripData = { title: string; rows: StripRow[]; placeholdersWhenEmpty: boolean; demo: boolean } | null;

const EXT = /\.(png|jpe?g|webp|svg|avif|gif)$/i;

/** Demo con `npm run dev` (salvo LOGOS_DEMO=0) o cuando LOGOS_DEMO=1. */
export function usingDemo() {
  if (process.env.LOGOS_DEMO === "1") return true;
  if (process.env.LOGOS_DEMO === "0") return false;
  return process.env.NODE_ENV === "development";
}

const toSrc = (image: string) => (image.startsWith("/") || /^https?:\/\//.test(image) ? image : `/logos/${image}`);

/** Combina el config elegido con las imágenes sueltas de public/logos/ y arma las filas. */
export function loadLogoStrip(): StripData {
  const demo = usingDemo();
  const cfg: LogosConfig = demo ? LOGOS_DEMO_CONFIG : LOGOS_CONFIG;
  if (!cfg.visible) return null;

  const items: LogoItem[] = [...cfg.items];
  if (cfg.autoInclude) {
    let files: string[] = [];
    try { files = readdirSync(path.join(process.cwd(), "public", "logos")).filter((f) => EXT.test(f)).sort(); } catch { /* sin carpeta */ }
    const known = new Set(items.map((i) => toSrc(i.image)));
    for (const f of files) {
      const src = `/logos/${f}`;
      if (!known.has(src)) items.push({ image: src, alt: f.replace(EXT, "").replace(/[-_]+/g, " "), enabled: true, grayscale: true });
    }
  }

  const rows: Record<FilaId, { logo: StripLogo; order: number }[]> = { arriba: [], abajo: [] };
  let auto = 0;
  items.forEach((it, i) => {
    if (!it.enabled) return;
    const row: FilaId = it.row ?? (auto++ % 2 === 0 ? "arriba" : "abajo");
    rows[row].push({ logo: { src: toSrc(it.image), alt: it.alt, grayscale: it.grayscale }, order: it.order ?? 1000 + i });
  });

  return {
    title: cfg.title,
    demo,
    placeholdersWhenEmpty: cfg.placeholdersWhenEmpty,
    rows: (Object.keys(cfg.rows) as FilaId[])
      .filter((id) => cfg.rows[id].visible)
      .map((id) => ({
        id, speed: cfg.rows[id].speed, direction: cfg.rows[id].direction,
        logos: rows[id].sort((a, b) => a.order - b.order).map((r) => r.logo),
      })),
  };
}
