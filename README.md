# ConnectPros — Local Lead Generation Platform

ConnectPros is a freelancer lead-discovery dashboard. It preserves the ConnectPros mascot/logo and uses permitted public business sources for discovery.

## Run

Backend:

```powershell
cd server
npm install
copy .env.example .env
npm run dev
```

Frontend:

```powershell
cd client
npm install
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`).

## Required for real lead discovery

Set in `server/.env`:

- `GOOGLE_PLACES_API_KEY`
- `GOOGLE_GEOCODING_API_KEY` (optional if the Places key should also be used for geocoding)
- `GEMINI_API_KEY` for Gemini outreach generation

Without Google credentials, discovery returns an explicit configuration error and no fake leads are generated. Without Gemini credentials, outreach generation returns an explicit provider-not-configured error.

Google APIs must be enabled and restricted appropriately for the project. Review Google Maps Platform terms and pricing. Only data permitted by the provider should be displayed.

## Lead API

- `POST /api/leads/discover`
- `GET /api/leads/manage`
- `POST /api/leads/manage`
- `DELETE /api/leads/manage/:placeId`

## Demo businesses

When Google Places credentials are not configured, `DEMO_MODE=true` (the default) enables clearly labeled fictional/demo businesses for hackathon presentation. Set `DEMO_MODE=false` to require Google credentials and disable demo fallback. Demo cards show a `DEMO BUSINESS` label and a demo-data banner; they are not verified leads and must not be treated as real prospects.

Leads are matched using only observable provider fields. “No public website” is presented as evidence for website-related services. The app does not claim a need where provider evidence is unavailable.

## Validation

- Frontend production build: passed
- Backend TypeScript build: passed
- Lead discovery with no Google key: explicit `503` configuration response
- Lead management and all previous auth/profile APIs are covered in local API testing
