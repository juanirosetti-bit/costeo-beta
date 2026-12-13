import { BRAND } from "./brand";

/**
 * A dónde lleva "Quiero seguir".
 * 1 local con link de Mercado Pago: directo a la suscripción.
 * Varios locales: WhatsApp para armar el plan (si no hay WhatsApp, también Mercado Pago).
 * Sin nada configurado: null (la app manda a "Tu opinión").
 */
export function continueTarget(business: { name: string; locations_count: number }): { href: string; label: string; kind: "mp" | "wa" } | null {
  const wa = BRAND.whatsapp
    ? `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(`Hola! Quiero seguir con ${BRAND.name} para ${business.name} (${business.locations_count} local${business.locations_count === 1 ? "" : "es"}).`)}`
    : "";
  if (BRAND.paymentLink && (business.locations_count <= 1 || !wa)) return { href: BRAND.paymentLink, label: "Suscribirme con Mercado Pago", kind: "mp" };
  if (wa) return { href: wa, label: "Quiero seguir", kind: "wa" };
  return null;
}
