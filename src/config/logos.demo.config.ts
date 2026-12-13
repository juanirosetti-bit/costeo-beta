import type { LogosConfig } from "./logos.types";

/**
 * Cinta de logos: configuración de DEMO, solo para desarrollo.
 * Usa imágenes genéricas de public/logos/demo/ para ver todas las opciones funcionando.
 * Se activa con `npm run dev` o con la variable LOGOS_DEMO=1. Nunca se usa en producción
 * salvo que alguien cargue LOGOS_DEMO=1 en Vercel.
 */
const n = Array.from({ length: 12 }, (_, i) => i + 1);

export const LOGOS_DEMO_CONFIG: LogosConfig = {
  title: "Demo de la cinta (solo desarrollo)",
  visible: true,
  autoInclude: false,
  placeholdersWhenEmpty: true,
  rows: {
    arriba: { speed: 55, direction: "izquierda", visible: true },
    abajo: { speed: 25, direction: "derecha", visible: true },
  },
  items: [
    ...n.map((i) => ({
      image: `/logos/demo/logo-${i}.svg`,
      alt: `Logo ${i}`,
      enabled: i !== 6, // el 6 apagado, para probar `enabled`
      grayscale: i !== 3 && i !== 9, // el 3 y el 9 siempre a color, para probar `grayscale`
      row: (i % 2 ? "arriba" : "abajo") as "arriba" | "abajo",
    })),
  ],
};
