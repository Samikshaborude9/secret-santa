# SantaCircle 🎅

Organise → Celebrate → Remember. Secret Santa for companies, teams, friends and family, with a 25 December "who was your Santa?" reveal.

- `backend/`  NestJS + Prisma (Neon Postgres). Photos are stored on the server in `backend/uploads/`.
- `frontend/` React + TypeScript + Tailwind v4 (Vite). "North Pole Night" theme from `docs/design2.html`.
- `docs/`     vision, PRD, roadmap, design system.

Each folder has its own `package.json` (npm, no workspace).

## Run it

```bash
# 1. backend  (http://localhost:4000)
cd backend
cp .env.example .env        # fill DATABASE_URL, DIRECT_URL, JWT secrets
npm install
npx prisma migrate deploy   # apply migrations to Neon
npm run start:dev

# 2. frontend (http://localhost:5173, proxies /api to the backend)
cd frontend
cp .env.example .env
npm install
npm run dev
```

The frontend reads its API base URL from `VITE_API_URL` (include `/api/v1`).
For Vercel, set this variable in the project's Environment Variables and redeploy;
it is public client-side configuration, not a place for secrets.

## Vercel deployment
Deploy the frontend and backend as separate Vercel projects:
- Frontend Root Directory: `frontend`; build with `npm run build`, output directory `dist`.
- Backend Root Directory: `backend`; use the NestJS framework preset and build with `npm run build`. Vercel detects the Nest entry point at `backend/src/main.ts`; keep its `NestFactory` bootstrap and `app.listen()` there. Configure `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `WEB_ORIGIN`, and `UPLOAD_DIR=/tmp/santacircle-uploads` in Vercel.
- The frontend rewrites `/api/*` to the backend deployment. Set its Vercel `VITE_API_URL` to `/api/v1` and redeploy.
- The frontend rewrites other paths to `index.html` so React Router routes such as `/app` work on direct visits and OAuth redirects.
- Set backend `WEB_ORIGIN` to the frontend origin. For Google sign-in through the frontend rewrite, set backend `GOOGLE_CALLBACK_URL` and Google's authorized redirect URI to `https://secret-santa-ui-three.vercel.app/api/v1/auth/google/callback`.

Vercel function storage under `/tmp` is temporary: uploaded photos will not persist across function instances. Use durable object storage for production uploads. Scheduled reminders also need a dedicated scheduler because Vercel functions do not stay running between requests.

## Sign-in
- **Google**: set `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in `backend/.env` (callback `http://localhost:4000/api/v1/auth/google/callback`).
- **Dev login**: with `DEV_LOGIN=true` the login page shows an email form. Never enable in production.

## Email
Without `RESEND_API_KEY`, emails are printed to the backend console.

## Tests
- `cd backend && npm test` runs the matching unit tests.
- `node backend/test/e2e.mjs` runs the end-to-end and privacy checks against a running API.

## Privacy contract
Only a giver can see their own recipient. The reveal is locked on the server until `revealAt`. Organisers never see pairs. Reveal emails never contain names.

## Differences from the planning docs
Photos use local `uploads/` storage (not R2/S3 presigned uploads), the collage studio uses a plain canvas (not Fabric.js), and the repo uses npm with separate `backend/` and `frontend/` folders (not a pnpm monorepo).
