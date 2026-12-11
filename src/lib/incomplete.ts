import type { BusinessData } from "./useBusinessData";

/** Recipe ids that use (directly or through a preparation) an ingredient with no price yet. */
export function incompleteRecipes(data: Pick<BusinessData, "ingredients" | "items">): Set<string> {
  const noPrice = new Set(data.ingredients.filter((i) => !(i.purchase_price > 0)).map((i) => i.id));
  const out = new Set<string>();
  let changed = true;
  for (let pass = 0; changed && pass < 6; pass++) {
    changed = false;
    for (const it of data.items) {
      if (out.has(it.recipe_id)) continue;
      if ((it.ingredient_id && noPrice.has(it.ingredient_id)) || (it.subrecipe_id && out.has(it.subrecipe_id))) {
        out.add(it.recipe_id); changed = true;
      }
    }
  }
  return out;
}
