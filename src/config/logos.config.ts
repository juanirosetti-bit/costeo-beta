import type { LogosConfig } from "./logos.types";

/**
 * Cinta de logos de la home: configuración de PRODUCCIÓN.
 *
 * Para sumar una imagen:
 * 1. Subila a public/logos/ (png, jpg, webp, svg o avif; mejor cuadrada y con fondo transparente).
 * 2. Agregá un ítem en `items`, por ejemplo:
 *      { image: "/logos/mi-local.png", alt: "Mi Local", enabled: true, grayscale: true, row: "arriba" },
 *    Con `autoInclude: true` no hace falta: cualquier imagen suelta en public/logos/ aparece sola.
 * 3. `enabled: false` la apaga sin borrar el archivo.
 *
 * Mientras no haya imágenes activas, cada fila muestra las tarjetas "Tu local acá".
 * Los cambios se publican al commitear: Vercel vuelve a construir la página.
 */
export const LOGOS_CONFIG: LogosConfig = {
  title: "Pensado para locales como el tuyo",
  visible: true,
  autoInclude: true,
  placeholdersWhenEmpty: true,
  rows: {
    arriba: { speed: 40, direction: "izquierda", visible: true },
    abajo: { speed: 30, direction: "derecha", visible: true },
  },
  items: [],
};
