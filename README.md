# GameDevFinder

A React app for game developers to find collaborators through portfolios, game preferences, swipes, and project pitches. Authentication and persistent data use Supabase.

**Start with [SUPABASE_SETUP.md](SUPABASE_SETUP.md).** It includes the SQL migration, Auth/SMTP/redirect settings, environment configuration, deployment instructions, and a two-account verification walkthrough.

```powershell
Copy-Item .env.example .env.local
# Fill in your Supabase Project URL and publishable key.
npm ci
npm start
```

Node.js 22+ is required. With no Supabase configuration, the app displays a setup screen. New projects start empty; there are no seeded developers, portfolios, requests, or fake images. The 150 predefined game types remain available.

Members can save and publish a profile, maintain up to 20 portfolio projects, filter and pass developers, send pitches, and accept/decline incoming requests. Accepted collaborators can access contact details; Postgres Row Level Security enforces this at the database. Project artwork uses real HTTPS image URLs, with no upload requirement. The app refreshes on focus, every 30 seconds while visible, and on demand.

## Validation

```powershell
npm run test:ci
npm run test:db
npm run build
npm run test:browser
```

Database tests run the actual migration in isolated PostgreSQL using PGlite. They never access a hosted project. Browser checks use installed Chrome (override with `CHROME_PATH`) and save screenshots in ignored `.cache/`. There are no production test fixtures or mock-data fallback paths.

## Structure

- `src/lib/`: Supabase configuration, persistence adapter, and database-to-UI mapping.
- `src/state/`: Authentication lifecycle, loading/errors, account isolation, filtering, and remote mutations.
- `src/components/`: Sign-in/recovery, profile editor, projects, swipes, requests, catalog, and accessible dialogs.
- `src/data/catalog.js`: Shared predefined game types, roles, and engines.
- `supabase/migrations/`: Schema, grants, row policies, validation triggers, and atomic profile-save RPC.

The frontend uses only a publishable/anon key. Never put secret/service-role keys in frontend environment variables. Existing browser demo data is discarded rather than uploaded to real accounts. Supabase manages its own browser authentication session; application records are stored in Postgres.
