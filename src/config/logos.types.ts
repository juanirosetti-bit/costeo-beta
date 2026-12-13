/** Tipos compartidos por logos.config.ts (producción) y logos.demo.config.ts (demo). */
export type FilaId = "arriba" | "abajo";

export type LogoItem = {
  /** Ruta de la imagen dentro de public/, por ejemplo "/logos/mi-local.png". También acepta solo "mi-local.png". */
  image: string;
  /** Texto alternativo (accesibilidad y tooltip). */
  alt: string;
  /** false la oculta sin borrar el archivo. */
  enabled: boolean;
  /** true: gris y a color al pasar el mouse. false: siempre a color. */
  grayscale: boolean;
  /** Fila donde va. Si falta, se reparten solas entre las dos filas. */
  row?: FilaId;
  /** Orden dentro de la fila (menor primero). Si falta, respeta el orden de la lista. */
  order?: number;
};

export type FilaConfig = {
  /** Velocidad en píxeles por segundo. 0 la deja quieta. */
  speed: number;
  direction: "izquierda" | "derecha";
  visible: boolean;
};

export type LogosConfig = {
  title: string;
  /** Mostrar la cinta en la home. */
  visible: boolean;
  /** Sumar solas las imágenes sueltas de public/logos/ que no estén en `items` (con grayscale activado). */
  autoInclude: boolean;
  /** Mostrar tarjetas "Tu local acá" en una fila sin imágenes activas. */
  placeholdersWhenEmpty: boolean;
  rows: Record<FilaId, FilaConfig>;
  items: LogoItem[];
};
