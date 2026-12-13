"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || "https://awtylinkkckuzbkceqzt.supabase.co",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_PQviuvBTmWWkbEIhsVKXHw_VAHnU0I_",
    );
  }
  return client;
}

export type Unit = "g" | "ml" | "u";

export type Business = {
  id: string; name: string; city: string | null; locations_count: number;
  trial_ends_at: string; created_at: string;
};
export type Channel = {
  id: string; business_id: string; name: string; commission_pct: number; price_markup_pct: number;
  /** Columnas opcionales: si la base todavía no las tiene, se guardan en el navegador (ver lib/margins). */
  fees_pct?: number; packaging_cost?: number;
};
export type Ingredient = {
  id: string; business_id: string; name: string; base_unit: Unit; purchase_desc: string | null;
  purchase_qty: number; purchase_price: number; waste_pct: number; price_updated_at: string;
};
export type Recipe = {
  id: string; business_id: string; name: string; is_subrecipe: boolean; yield_qty: number; yield_unit: Unit;
  sale_price: number | null; target_food_cost_pct: number; category: string | null;
};
export type RecipeItem = { id: string; recipe_id: string; ingredient_id: string | null; subrecipe_id: string | null; qty: number };
export type DishMargin = {
  recipe_id: string; business_id: string; name: string; category: string | null; unit_cost: number;
  channel_id: string; channel: string; commission_pct: number; channel_price: number | null;
  profit_per_unit: number | null; food_cost_pct: number | null; target_food_cost_pct: number; suggested_price: number;
};
export type PriceChange = { ingredient_id: string; purchase_qty: number; purchase_price: number; created_at: string };
