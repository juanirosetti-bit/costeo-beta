"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase, type Channel, type DishMargin, type Ingredient, type PriceChange, type Recipe, type RecipeItem } from "./supabase";
import { enrichMargins, type Margin } from "./margins";

export type BusinessData = {
  channels: Channel[]; ingredients: Ingredient[]; recipes: Recipe[]; items: RecipeItem[]; margins: Margin[]; history: PriceChange[];
};

export function useBusinessData(businessId: string | null) {
  const [data, setData] = useState<BusinessData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!businessId) return;
    const sb = supabase();
    const [c, i, r, m] = await Promise.all([
      sb.from("channels").select("*").eq("business_id", businessId).order("created_at"),
      sb.from("ingredients").select("*").eq("business_id", businessId).order("name"),
      sb.from("recipes").select("*").eq("business_id", businessId).order("name"),
      sb.from("dish_margins").select("*").eq("business_id", businessId),
    ]);
    const recipeIds = (r.data ?? []).map((x) => x.id);
    const it = recipeIds.length
      ? await sb.from("recipe_items").select("*").in("recipe_id", recipeIds)
      : { data: [], error: null };
    const ingIds = (i.data ?? []).map((x) => x.id);
    const since = new Date(Date.now() - 60 * 864e5).toISOString();
    const h = ingIds.length
      ? await sb.from("ingredient_price_history").select("ingredient_id,purchase_qty,purchase_price,created_at")
        .in("ingredient_id", ingIds).gte("created_at", since).order("created_at")
      : { data: [], error: null };
    const err = c.error ?? i.error ?? r.error ?? m.error ?? it.error ?? h.error;
    if (err) { setError(err.message); return; }
    setError(null);
    const num = <T,>(rows: T[]) => rows.map((row) => {
      const o = { ...(row as Record<string, unknown>) };
      for (const k of Object.keys(o)) if (typeof o[k] === "string" && /^-?\d+(\.\d+)?$/.test(o[k] as string) && !k.endsWith("id") && k !== "name") o[k] = Number(o[k]);
      return o as unknown as T;
    });
    const channels = num<Channel>(c.data ?? []);
    setData({
      channels, ingredients: num(i.data ?? []), recipes: num(r.data ?? []),
      items: num(it.data ?? []), margins: enrichMargins(num<DishMargin>(m.data ?? []), channels), history: num(h.data ?? []),
    });
  }, [businessId]);

  // Fetching on mount / when the business changes is the intended effect here.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { reload(); }, [reload]);
  return { data, error, reload };
}
