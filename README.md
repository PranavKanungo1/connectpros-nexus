# ConnectPros

ConnectPros is an AI-powered professional collaboration and freelance marketplace demo for a hackathon presentation.

## Repository layout

- `client/` — React/Vite responsive frontend
- `server/` — Express/TypeScript API
- `prisma/schema.prisma` — reference PostgreSQL schema
- `server/.env.example` — backend environment variables

## Run locally

Frontend:

```powershell
cd client
npm install
npm run dev
```

Backend:

```powershell
cd server
npm install
copy .env.example .env
npm run dev
```

The API listens on `http://localhost:4000`; the frontend uses `http://localhost:4000/api` for registration.

The development API intentionally uses local JSON files under `server/data` because this repository is delivered without managed PostgreSQL or secret credentials. The included Prisma schema describes the target PostgreSQL architecture.

## External integrations

- `GEMINI_API_KEY` / `GEMINI_MODEL`: enables Gemini text generation. Without a key, `/api/ai/generate` returns an explicit 503.
- `ADMIN_EMAILS`: comma-separated emails with access to `/api/admin/*`.
- Razorpay variables: payments remain disabled and return explicit configuration messages.

## Validation performed

- Frontend and backend production builds
- Health endpoint
- Registration, login, protected `/me`, logout
- Profile upsert and freelancer filters
- Project search/create/update/delete and application submission/status
- Team create/join/role assignment and messaging
- Rule-based AI matching and unconfigured-provider behavior
- Transparent SkillProof, admin authorization, and unconfigured payment behavior

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET/POST/PATCH/DELETE /api/projects`
- `POST /api/projects/:id/applications`, `GET/PATCH /api/applications/*`
- `GET/PUT /api/profiles/me`, `GET /api/freelancers`
- `POST/GET /api/teams`, team join/role routes
- `GET/POST /api/conversations/:userId/messages`
- `POST /api/ai/generate`, `GET /api/ai/project-matches`, `GET /api/ai/talent-matches/:projectId`
- `POST/GET /api/skillproof/assessments`
- `GET /api/admin/stats`, `GET /api/admin/users`
- `POST /api/payments/create-order`
