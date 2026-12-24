# Flight Center

Fake airline site for your home airport: book, get approved, check in, get a QR boarding pass, scan it at security and at the gate. Includes a bank, a staff panel and a live departures board.

## Setup (about 10 minutes)

1. **Supabase**: create a free project, open SQL Editor, paste `supabase/schema.sql`, run it.
2. **Keys**: Project Settings > API. Copy the Project URL and the `service_role` key.
3. **Vercel**: import this repo and add three environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `STAFF_PASSWORD` (anything you like)
4. Deploy. Open `/staff` and log in with your staff password.

## Pages

- `/` sign up / log in (everyone starts with $500)
- `/book`, `/trips`, `/bank` for passengers
- `/staff` approvals, flights (gate, status, delays), money
- `/staff/scan` camera scanner: Security and Boarding gate modes, fullscreen green tick or red cross
- `/board` departures board for a TV

## Run locally

```
cp .env.example .env.local   # fill in the values
npm install
npm run dev
```
Camera scanning needs HTTPS, which Vercel provides (localhost also works).
