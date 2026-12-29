# Cordon — Trust Gate for the Agentic Web

## Frontend

The Vite application is in `frontend/`. Install dependencies there and start it with `pnpm dev`.

### Supabase Auth setup

1. Copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_SUPABASE_URL` plus `VITE_SUPABASE_PUBLISHABLE_KEY` from the Supabase project settings.
2. In Supabase Auth URL configuration, allow the local app origin (usually `http://localhost:5173`) and the deployed origin. The app returns verification and password-recovery links to `/auth/callback`.
3. Configure the email templates to use the redirect URL supplied by the app. Password recovery continues to `/reset-password` after the callback validates the Supabase session.

Only the project URL and publishable key belong in frontend environment variables. Never add a Supabase service-role key to this repository or browser bundle.

The public routes are `/`, `/features`, and `/architecture`; authentication routes are `/login`, `/signup`, `/forgot-password`, `/reset-password`, and `/auth/callback`.

## Trust-gate reference demo

Open `/demo/hotel-gate` to run a local hotel-cart flow. Choose the manipulated peer fixture, inspect its original instruction and proposed add-on, and reject it to verify the scenario cart stays unchanged. The benign fixture is also held until explicitly approved. Both are synthetic local fixtures; the page makes no peer or booking network calls. Risk scores are deterministic heuristics, not proof of malicious intent.

This demo is not protection for arbitrary browser code or production writes. The repository has no Agentic Web runtime, peer identity attestation, backend action endpoint, or durable audit store. The WebMCP investigation and smallest valid integration boundary are documented in `frontend/src/lib/trust-gate/README.md`.

Run the security unit tests from `frontend/` with `pnpm test`.
