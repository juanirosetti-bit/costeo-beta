# Costeo · beta

Web para que negocios gastronómicos vean el costo y el margen real de cada plato por canal (salón, take away, PedidosYa, Rappi), cargando la carta y los tickets con una foto.

## Stack
- Next.js (App Router, todo en el cliente) + Tailwind
- Supabase (proyecto `costeo-gastro-beta`): Auth, Postgres con RLS, Storage (`uploads`), Edge Function `parse-upload`
- Claude (Opus 5.5, esfuerzo bajo) lee cartas y tickets desde la Edge Function

## Correr local
```
cp .env.example .env.local
npm install
npm run dev
```

## Publicar en Vercel
Importar el repo en Vercel y cargar las variables de `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Son públicas por diseño: la seguridad la da RLS.

## Pendiente en Supabase (dashboard)
1. Edge Functions → Secrets: agregar `ANTHROPIC_API_KEY`.
2. Authentication → Sign In / Providers → Email: desactivar "Confirm email" para la beta (el mail de confirmación del plan gratis tiene límite de envíos por hora), o configurar un SMTP propio.
3. Authentication → URL Configuration: poner la URL de Vercel como Site URL.

## Código de la Edge Function
`supabase/functions/parse-upload/index.ts` (desplegada con verify_jwt activado).
