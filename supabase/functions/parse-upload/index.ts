// Reads a ticket/invoice photo or a menu photo with an AI model (Gemini free tier or Claude) and stores structured data in uploads.parsed.
// The caller must be signed in; all reads/writes go through RLS with the caller's JWT.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";
import { encodeBase64 } from "jsr:@std/encoding/base64";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const unit = { type: "string", enum: ["g", "ml", "u"] };

const TICKET_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["supplier", "date", "invoice_number", "items"],
  properties: {
    supplier: { type: "string", description: "Proveedor, vacío si no se ve" },
    date: { type: "string", description: "Fecha YYYY-MM-DD, vacío si no se ve" },
    invoice_number: { type: "string", description: "Punto de venta y número, vacío si no hay" },
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["raw_name", "matched_ingredient_id", "suggested_name", "base_unit", "base_qty", "total_price", "confidence"],
        properties: {
          raw_name: { type: "string" },
          matched_ingredient_id: { type: "string", description: "id de un insumo existente si es el mismo producto, si no vacío" },
          suggested_name: { type: "string", description: "Nombre corto y genérico del insumo, ej. 'Tomate', 'Carne picada'" },
          base_unit: unit,
          base_qty: { type: "number", description: "Cantidad total comprada en la unidad base (g, ml o unidades)" },
          total_price: { type: "number", description: "Precio total pagado por ese renglón en ARS, con impuestos" },
          confidence: { type: "string", enum: ["alta", "media", "baja"] },
        },
      },
    },
  },
};

const MENU_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["dishes"],
  properties: {
    dishes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "category", "sale_price", "ingredients"],
        properties: {
          name: { type: "string" },
          category: { type: "string" },
          sale_price: { type: "number", description: "Precio en ARS de la carta, 0 si no figura" },
          ingredients: {
            type: "array",
            description: "Receta estimada para UNA porción",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "base_unit", "qty"],
              properties: { name: { type: "string" }, base_unit: unit, qty: { type: "number" } },
            },
          },
        },
      },
    },
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const auth = req.headers.get("Authorization") ?? "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });

  let uploadId: string;
  try {
    ({ upload_id: uploadId } = await req.json());
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  const { data: up, error: upErr } = await sb.from("uploads").select("*").eq("id", uploadId).single();
  if (upErr || !up) return json({ error: "upload_not_found" }, 404);
  if (up.kind !== "ticket" && up.kind !== "menu") return json({ error: "unsupported_kind" }, 400);

  const fail = async (msg: string, status = 500) => {
    await sb.from("uploads").update({ status: "failed", error: msg }).eq("id", uploadId);
    return json({ error: msg }, status);
  };

  const { data: file, error: dlErr } = await sb.storage.from("uploads").download(up.storage_path);
  if (dlErr || !file) return fail("download_failed");
  const mediaType = file.type || "image/jpeg";
  const data = encodeBase64(new Uint8Array(await file.arrayBuffer()));
  const fileBlock = mediaType === "application/pdf"
    ? { type: "document" as const, source: { type: "base64" as const, media_type: "application/pdf" as const, data } }
    : { type: "image" as const, source: { type: "base64" as const, media_type: mediaType as "image/jpeg", data } };

  let instructions: string;
  let schema: Record<string, unknown>;
  if (up.kind === "ticket") {
    const { data: ings } = await sb.from("ingredients").select("id,name,base_unit").eq("business_id", up.business_id);
    instructions =
      "Sos un asistente de costos para gastronomía en Argentina. Leé este ticket, factura o remito (puede estar escrito a mano). " +
      "Extraé cada renglón de compra. Convertí la cantidad a la unidad base: kilos y gramos a g, litros a ml, y unidades o docenas a u " +
      "(ej. 'caj tomate 18kg' = 18000 g; '2 doc huevos' = 24 u). total_price es lo pagado por todo el renglón en pesos. " +
      "Si un renglón es el mismo producto que un insumo existente, poné su id en matched_ingredient_id. " +
      "No inventes renglones que no se leen; si dudás, confidence 'baja'.\n\nInsumos existentes:\n" +
      JSON.stringify(ings ?? []);
    schema = TICKET_SCHEMA;
  } else {
    instructions =
      "Sos un asistente de costos para gastronomía en Argentina. Esta es la carta de un local. Listá cada plato con su categoría y precio. " +
      "Para cada plato estimá una receta típica argentina para UNA porción, con ingredientes genéricos (ej. 'Carne picada', 'Pan de hamburguesa', 'Queso cheddar') " +
      "y cantidades realistas en g, ml o u. Incluí solo ingredientes que pesan en el costo (no sal ni pimienta). El dueño va a corregir después.";
    schema = MENU_SCHEMA;
  }

  try {
    // Free option: Gemini Flash (free tier) if GEMINI_API_KEY is set; otherwise Claude.
    let rawJson: string;
    // Accept GEMINI_API_KEY or any secret whose name mentions "gemini" (e.g. "Gemini API Key").
    const env = Deno.env.toObject();
    const geminiName = "GEMINI_API_KEY" in env
      ? "GEMINI_API_KEY"
      : Object.keys(env).sort().reverse().find((k) => /gemini/i.test(k) && env[k]?.trim());
    const geminiKey = geminiName ? env[geminiName]?.trim() : undefined;
    if (geminiKey) {
      const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.8-flash";
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ inline_data: { mime_type: mediaType, data } }, { text: instructions }] }],
          generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema },
        }),
      });
      if (r.status === 429) return fail("rate_limited", 429);
      if (r.status === 401) return fail("ai_key_missing", 500);
      if (!r.ok) { const t = await r.text(); console.error("gemini", r.status, t); return fail(`ai_error_${r.status}: ${t.slice(0, 200)}`, 502); }
      const body = await r.json();
      const cand = body?.candidates?.[0];
      if (cand?.finishReason === "MAX_TOKENS") return fail("too_long", 422);
      rawJson = (cand?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
      if (!rawJson) return fail("refused", 422);
    } else {
      const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY")?.trim();
      if (!anthropicKey) return fail("ai_key_missing");
      const anthropic = new Anthropic({ apiKey: anthropicKey });
      const res = await anthropic.messages.create({
        model: "claude-opus-5-5",
        max_tokens: 16000,
        output_config: { effort: "low", format: { type: "json_schema", schema } },
        messages: [{ role: "user", content: [fileBlock, { type: "text", text: instructions }] }],
      } as Anthropic.MessageCreateParamsNonStreaming);
      if (res.stop_reason === "refusal") return fail("refused", 422);
      if (res.stop_reason === "max_tokens") return fail("too_long", 422);
      const text = res.content.find((b) => b.type === "text");
      if (!text || text.type !== "text") return fail("no_output");
      rawJson = text.text;
    }
    const parsed = JSON.parse(rawJson);

    let invoiceKey: string | null = null;
    if (up.kind === "ticket" && parsed.invoice_number) {
      invoiceKey = `${parsed.supplier}|${parsed.invoice_number}`.toLowerCase().replace(/\s+/g, "");
      const { data: dup } = await sb.from("uploads").select("id").eq("business_id", up.business_id)
        .eq("invoice_key", invoiceKey).neq("id", uploadId).maybeSingle();
      if (dup) {
        await sb.from("uploads").update({ status: "failed", error: "duplicate", parsed }).eq("id", uploadId);
        return json({ error: "duplicate", parsed }, 409);
      }
    }
    await sb.from("uploads").update({ status: "parsed", parsed, invoice_key: invoiceKey, error: null }).eq("id", uploadId);
    return json({ parsed });
  } catch (e) {
    console.error(e);
    if (e instanceof Anthropic.RateLimitError) return fail("rate_limited", 429);
    if (e instanceof Anthropic.AuthenticationError) return fail("ai_key_missing", 500);
    if (e instanceof Anthropic.APIError) return fail(`ai_error_${e.status}`, 502);
    if (e instanceof SyntaxError) return fail("bad_ai_json");
    await sb.from("uploads").update({ status: "failed", error: `unexpected: ${String((e as Error)?.message ?? e).slice(0, 300)}` }).eq("id", uploadId);
    return json({ error: "unexpected" }, 500);
  }
});
