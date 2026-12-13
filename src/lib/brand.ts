export const BRAND = {
  name: "Rinde",
  tagline: "Cuánto te queda por cada pedido",
  /** Precio mensual por local que se ofrece al terminar la prueba. */
  pricePerLocation: 25000,
  /** WhatsApp del equipo (solo números, con 549). Vacío = el botón lleva a "Tu opinión". */
  whatsapp: "",
  /**
   * Link de suscripción de Mercado Pago (Tu negocio > Suscripciones > Crear plan, precio por local).
   * Vacío = el botón de pago no aparece y se usa el WhatsApp.
   */
  paymentLink: "",
} as const;
