import type { Channel, DishMargin, Ingredient, RecipeItem } from "./supabase";

/** Impuestos (IVA/IIBB) y comisión del medio de cobro, % sobre el precio. Default si el canal no lo tiene cargado. */
export const DEFAULT_FEES_PCT = 5;

type Extras = { fees_pct: number; packaging_cost: number };
const LS_KEY = (id: string) => `rinde.channel.${id}`;

/** Lee impuestos y packaging del canal: de la base si existen las columnas, si no del navegador. */
export function channelExtras(c: Channel): Extras {
  if (typeof c.fees_pct === "number" || typeof c.packaging_cost === "number") {
    return { fees_pct: Number(c.fees_pct ?? DEFAULT_FEES_PCT), packaging_cost: Number(c.packaging_cost ?? 0) };
  }
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(LS_KEY(c.id)) : null;
    if (raw) {
      const v = JSON.parse(raw) as Partial<Extras>;
      return { fees_pct: Number(v.fees_pct ?? DEFAULT_FEES_PCT), packaging_cost: Number(v.packaging_cost ?? 0) };
    }
  } catch { /* ignore */ }
  return { fees_pct: DEFAULT_FEES_PCT, packaging_cost: 0 };
}

export const extrasInDb = (c: Channel) => typeof c.fees_pct === "number" || typeof c.packaging_cost === "number";

export function saveLocalExtras(id: string, v: Extras) {
  try { window.localStorage.setItem(LS_KEY(id), JSON.stringify(v)); } catch { /* ignore */ }
}

export type Margin = DishMargin & { fees_pct: number; packaging_cost: number; commission_amount: number; fees_amount: number };

/**
 * "Te queda" real por pedido: precio del canal menos comisión, impuestos y cobro, packaging e ingredientes.
 * Recalcula sobre la vista para no depender de que la base ya reste impuestos y packaging.
 */
export function enrichMargins(rows: DishMargin[], channels: Channel[]): Margin[] {
  return rows.map((m) => {
    const ch = channels.find((c) => c.id === m.channel_id);
    const ex = ch ? channelExtras(ch) : { fees_pct: DEFAULT_FEES_PCT, packaging_cost: 0 };
    const price = m.channel_price == null ? null : Number(m.channel_price);
    if (price == null || m.unit_cost == null) {
      return { ...m, ...ex, commission_amount: 0, fees_amount: 0, profit_per_unit: null, food_cost_pct: null };
    }
    const commission_amount = (price * Number(m.commission_pct)) / 100;
    const fees_amount = (price * ex.fees_pct) / 100;
    const left = price - commission_amount - fees_amount - ex.packaging_cost - Number(m.unit_cost);
    return {
      ...m, ...ex, commission_amount, fees_amount,
      profit_per_unit: Math.round(left * 100) / 100,
      food_cost_pct: price > 0 ? Math.round((1000 * Number(m.unit_cost)) / price) / 10 : null,
    };
  });
}

const ingUnitCost = (i: Ingredient) =>
  i.purchase_qty > 0 ? i.purchase_price / i.purchase_qty / Math.max(0.05, 1 - (i.waste_pct || 0) / 100) : 0;

const roundUp100 = (n: number) => Math.ceil(n / 100) * 100;

export type Action = { tone: "bad" | "warn"; short: string; long: string };

/** Qué hacer con un plato en un canal, en pesos. null si está bien. */
export function actionFor(row: Margin, all: Margin[], items: RecipeItem[], ingredients: Ingredient[]): Action | null {
  const price = row.channel_price == null ? null : Number(row.channel_price);
  const left = row.profit_per_unit == null ? null : Number(row.profit_per_unit);
  if (price == null || left == null || price <= 0) return null;
  const keep = 1 - (Number(row.commission_pct) + row.fees_pct) / 100;
  if (keep <= 0.05) return null;
  const cost = Number(row.unit_cost);
  const isApp = Number(row.commission_pct) > 0;

  // Insumo que más pesa en el plato
  const heavy = items.filter((it) => it.recipe_id === row.recipe_id && it.ingredient_id)
    .map((it) => { const ing = ingredients.find((i) => i.id === it.ingredient_id); return ing ? { name: ing.name, v: ingUnitCost(ing) * it.qty } : null; })
    .filter((x): x is { name: string; v: number } => !!x).sort((a, b) => b.v - a.v)[0];
  const portionTip = heavy && cost > 0 && heavy.v / cost > 0.3
    ? ` O revisá la porción de ${heavy.name.toLowerCase()}: con 10% menos recuperás ${fmt(heavy.v * 0.1)} por pedido.` : "";
  const promoTip = isApp ? " Si está en una promo de la app, sacalo de la promo." : "";

  if (left < 0) {
    const p = roundUp100((cost + row.packaging_cost) / keep);
    return {
      tone: "bad",
      short: `Cobralo al menos ${fmt(p)}`,
      long: `Perdés ${fmt(-left)} por pedido. Para no perder, cobralo al menos ${fmt(p)} en ${row.channel} (+${fmt(p - price)}).${promoTip}${portionTip}`,
    };
  }

  // Comparar con el canal donde más te queda (normalmente el salón)
  const best = all.filter((m) => m.recipe_id === row.recipe_id && m.profit_per_unit != null)
    .sort((a, b) => Number(b.profit_per_unit) - Number(a.profit_per_unit))[0];
  const bestLeft = best ? Number(best.profit_per_unit) : left;
  if (best && best.channel_id !== row.channel_id && left < bestLeft * 0.6) {
    const p = roundUp100((bestLeft + cost + row.packaging_cost) / keep);
    const delta = p - price;
    return {
      tone: "warn",
      short: `Subí ${fmt(delta)} solo en ${row.channel}`,
      long: `En ${row.channel} te quedan ${fmt(left)} y en ${best.channel} ${fmt(bestLeft)}. Subiéndolo ${fmt(delta)} solo en ${row.channel} te queda lo mismo, sin tocar el precio del salón.${promoTip}${portionTip}`,
    };
  }
  if (left < price * 0.12) {
    return { tone: "warn", short: "Te deja poco", long: `Te quedan ${fmt(left)} de ${fmt(price)}.${promoTip}${portionTip}`.trim() };
  }
  return null;
}

const ars = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const fmt = (n: number) => ars.format(Math.round(n));
