# Penca — Copa América

La quiniela de la Copa América para jugar entre amigos: pronosticá el marcador de cada
partido, sumá puntos y competí en el ranking general o en tu propio grupo.

## Stack

- **Next.js 14** (App Router) + TypeScript + Tailwind CSS
- **Supabase** — Postgres, Auth y Row Level Security
- **Vercel** — hosting, con auto-deploy en cada push a `main`, más un Cron Job para sincronizar
  resultados
- Login simulado hoy (cualquier nombre entra) sobre **Supabase anonymous auth** real, así el
  cambio a Tienda Inglesa real el día de mañana es solo swapear la llamada de login, sin tocar
  el resto de la app.

Esta máquina no tiene Node.js instalado, así que este proyecto se escribió a mano sin poder
correr `npm install` / `npm run dev` localmente. La primera vez que lo abras en una máquina con
Node (o quede conectado a Vercel), el build va a ser la primera verificación real de que todo
compila — revisá el log del primer deploy con atención.

## Puesta en marcha

### 1. Crear el proyecto en Supabase

1. Entrá a [supabase.com](https://supabase.com) y creá un proyecto nuevo.
2. Andá a **SQL Editor** y corré, en orden:
   - `supabase/schema.sql` — crea las tablas, RLS y el trigger que calcula los puntos.
   - `supabase/seed_matches.sql` — carga los 16 equipos placeholder y los 32 partidos.
3. Andá a **Authentication → Providers** y activá **Anonymous Sign-Ins** (es lo que usa el
   login simulado).
4. Copiá **Project URL**, **anon public key** y **service_role key** desde
   **Project Settings → API** (la service_role key es solo para el paso 4 de más abajo — nunca
   va con el prefijo `NEXT_PUBLIC_` ni se expone al navegador).

### 2. Variables de entorno

Copiá `.env.example` a `.env.local` y completá al menos:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

El resto (`SUPABASE_SERVICE_ROLE_KEY`, `API_FOOTBALL_KEY`, `CRON_SECRET`,
`SYNC_SCORES_SECRET`) es para el sincronizador de resultados en vivo — no hace falta para
levantar la app y probar el login/partidos/ranking/grupos localmente.

### 3. Instalar y correr

```
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

### 4. Desplegar en Vercel con auto-deploy desde GitHub

1. Este repo ya está en GitHub. En [vercel.com](https://vercel.com), **Add New → Project**,
   importá `IvanCasavieja/penca`.
2. Cargá las variables de entorno en **Project Settings → Environment Variables**:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
   `API_FOOTBALL_KEY`, `CRON_SECRET` (poné cualquier string largo y random — Vercel lo usa
   automáticamente como token del Cron Job, no hay que configurar nada más de tu lado).
3. Deploy. A partir de ahí, cada push a `main` dispara un build y deploy automático.
4. El Cron Job ya está declarado en `vercel.json` (pega `/api/sync-scores` cada 5 minutos) —
   Vercel lo activa solo al detectar ese archivo, no hace falta crearlo a mano en el dashboard.

## Resultados en vivo

`src/app/api/sync-scores/route.ts` consulta **API-Football** (api-sports.io — gratis en
desarrollo, ~US$19/mes el plan Pro para el torneo real) por cada partido que tenga un
`external_fixture_id` cargado, y actualiza `matches` con el resultado — el trigger de Postgres
se encarga de repartir los puntos de ahí en más. Mientras no exista el fixture real de la Copa
América (el sorteo todavía no pasó), esa columna queda en `null` en todos los partidos y el job
no tiene nada que sincronizar; es infraestructura lista para el día que haya cruces reales.

Por defecto pega cada 5 minutos vía **Vercel Cron** (`vercel.json`). Si en el torneo real se
necesita algo más frecuente (cada 1 minuto durante los partidos, por ejemplo) y el plan de
Vercel no lo permite, la ruta también acepta ser llamada desde afuera —un Render Cron Job, un
GitHub Actions con `schedule`, o cron-job.org— mandando
`Authorization: Bearer <SYNC_SCORES_SECRET>`.

## Qué falta

- [ ] Cargar los equipos y cruces reales una vez que CONMEBOL confirme el fixture (y sus
      `external_fixture_id` de API-Football, para que el sync empiece a actualizar solo)
- [ ] Reemplazar el login simulado por el login real de Tienda Inglesa cuando haya acceso a
      su API/OAuth
- [ ] Probar el primer build en una máquina con Node (o directamente en Vercel) y resolver lo
      que aparezca — todavía nada de esto se ejecutó
