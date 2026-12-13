export const BRAND = {
  name: "Rinde",
  tagline: "Cuánto te queda por cada pedido",
  /** Precio mensual por local que se ofrece al terminar la prueba. */
  pricePerLocation: 25000,
  /** WhatsApp del equipo (solo números, con 549). Vacío = el botón lleva a "Tu opinión". */
  whatsapp: "5492995111982",
  /**
   * Link de suscripción (Mercado Pago u otro). Vacío = se cobra por transferencia:
   * el botón abre WhatsApp y ahí se pasa el alias.
   */
  paymentLink: "",
  /** Alias para transferir y nombre del titular de la cuenta. Si están, la app los muestra al final de la prueba. */
  alias: "RINDEAPP",
  aliasHolder: "JUAN IGNACIO ROSETTI LAVIGNE.",
} as const;
