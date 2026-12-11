"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase, type Channel, type DishMargin, type Ingredient, type Recipe, type RecipeItem } from "./supabase";

export type BusinessData = {
  channels: Channel[]; ingredients: Ingredient[]; recipes: Recipe[]; items: RecipeItem[]; margins: DishMargin[];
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
    const err = c.error ?? i.error ?? r.error ?? m.error ?? it.error;
    if (err) { setError(err.message); return; }
    setError(null);
    const num = <T,>(rows: T[]) => rows.map((row) => {
      const o = { ...(row as Record<string, unknown>) };
      for (const k of Object.keys(o)) if (typeof o[k] === "string" && /^-?\d+(\.\d+)?$/.test(o[k] as string) && !k.endsWith("id") && k !== "name") o[k] = Number(o[k]);
      return o as unknown as T;
    });
    setData({
      channels: num(c.data ?? []), ingredients: num(i.data ?? []), recipes: num(r.data ?? []),
      items: num(it.data ?? []), margins: num(m.data ?? []),
    });
  }, [businessId]);

  // Fetching on mount / when the business changes is the intended effect here.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { reload(); }, [reload]);
  return { data, error, reload };
}
