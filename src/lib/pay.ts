import { BRAND } from "./brand";

/**
 * A dónde lleva "Quiero seguir".
 * Con link de suscripción y 1 local: directo al link.
 * Si no: WhatsApp, donde se pasa el alias para transferir cada mes.
 * Sin nada configurado: null (la app manda a "Tu opinión").
 */
export function continueTarget(business: { name: string; locations_count: number }): { href: string; label: string; kind: "mp" | "wa" } | null {
  const n = business.locations_count;
  const wa = BRAND.whatsapp
    ? `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(BRAND.alias ? `Hola! Te mando el comprobante de ${BRAND.name} para ${business.name} (${n} local${n === 1 ? "" : "es"}).` : `Hola! Quiero seguir con ${BRAND.name} para ${business.name} (${n} local${n === 1 ? "" : "es"}). ¿Me pasás el alias para transferir?`)}`
    : "";
  if (BRAND.paymentLink && (business.locations_count <= 1 || !wa)) return { href: BRAND.paymentLink, label: "Suscribirme con Mercado Pago", kind: "mp" };
  if (wa) return { href: wa, label: BRAND.alias ? "Mandar comprobante" : "Quiero seguir (pago por transferencia)", kind: "wa" };
  return null;
}

/** Datos para transferir, si el alias está cargado. */
export function transferInfo(business: { name: string; locations_count: number }) {
  if (!BRAND.alias) return null;
  return { alias: BRAND.alias, holder: BRAND.aliasHolder, amount: BRAND.pricePerLocation * Math.max(1, business.locations_count), ref: business.name };
}
