const ars = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
export const money = (n: number | null | undefined) => (n == null || Number.isNaN(Number(n)) ? "—" : ars.format(Number(n)));
export const pct = (n: number | null | undefined) => (n == null ? "—" : `${Number(n).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%`);
export const unitLabel = { g: "g", ml: "ml", u: "unid." } as const;
export const bigUnit = { g: "kg", ml: "litro", u: "unidad" } as const;
/** price per kg / litro / unidad */
export const pricePerBig = (price: number, qty: number, unit: "g" | "ml" | "u") =>
  unit === "u" ? price / qty : (price / qty) * 1000;
export const errMsg = (e: unknown) => (e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : "Algo salió mal");
