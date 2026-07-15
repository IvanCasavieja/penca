# Penca — Copa América

La quiniela de la Copa América para jugar entre amigos: pronosticá el marcador de cada
partido, sumá puntos y competí en el ranking general o en tu propio grupo.

## Stack

- **Next.js 14** (App Router) + TypeScript + Tailwind CSS
- **Supabase** — Postgres, Auth y Row Level Security
- **Vercel** — hosting, con auto-deploy en cada push a `main`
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
4. Copiá **Project URL** y **anon public key** desde **Project Settings → API**.

### 2. Variables de entorno

Copiá `.env.example` a `.env.local` y completá:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

(`API_FOOTBALL_KEY` y `SYNC_SCORES_SECRET` son para el sincronizador de resultados en vivo —
ver más abajo, no hacen falta para levantar la app localmente.)

### 3. Instalar y correr

```
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

### 4. Desplegar en Vercel con auto-deploy desde GitHub

1. Subí este repo a GitHub (`git remote add origin ...` y `git push -u origin main`).
2. En [vercel.com](https://vercel.com), **Add New → Project**, importá el repo.
3. Cargá las mismas variables de entorno (`NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`) en **Project Settings → Environment Variables**.
4. Deploy. A partir de ahí, cada push a `main` dispara un build y deploy automático — es
   el comportamiento por defecto de Vercel con un repo de GitHub conectado, no hay que
   configurar nada más.

## Resultados en vivo (pendiente de conectar)

Para completar los partidos automáticamente hace falta un job que consulte una API de
resultados y actualice la tabla `matches` (eso dispara el trigger que reparte los puntos
solo). Recomendación: **API-Football** (api-sports.io) — gratis en desarrollo (100
requests/día), plan Pro ~US$19/mes (7.500 requests/día) para el torneo real.

El lugar más simple para correr ese job es un **Vercel Cron Job** pegándole a una API route
propia (`/api/sync-scores`) cada 1-2 minutos durante los días de partido — no hace falta un
servicio aparte en Render para esto. Si en algún momento se necesita un worker más "siempre
encendido" (por ejemplo, para escuchar webhooks en vez de hacer polling), ahí sí tiene sentido
sumar Render. Esta pieza todavía no está implementada — es el próximo paso natural del
desarrollo.

## Qué falta

- [ ] Job de sincronización de resultados (API-Football → `matches`)
- [ ] Reemplazar el login simulado por el login real de Tienda Inglesa cuando haya acceso a
      su API/OAuth
- [ ] Cargar los equipos y cruces reales una vez que CONMEBOL confirme el fixture
- [ ] Bracket visual de eliminación directa con las líneas conectoras (en el prototipo de
      diseño ya está resuelto; falta portarlo a este código)
- [ ] Animación de confeti + fondo de estadio del login (también resuelto en el prototipo,
      pendiente de portar)
