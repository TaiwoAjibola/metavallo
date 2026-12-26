# Metavallo

**A calm, private health companion for you and your family.** Understand your results, keep your records, and stay on top of medicines, vaccinations and appointments. Built as an installable PWA for low-data, real-life care.

> Metavallo explains health information. It does not diagnose conditions, prescribe medicine, or replace a doctor.

---

## What is in the MVP

The product scope's 14 launch priorities are implemented:

1. **Accounts and health profiles** with a family-first model (one account, many authorised profiles).
2. **Document upload and private storage** (PDF, photos and text; originals are never replaced).
3. **AI test-result interpretation** in plain language, with flags and follow-up guidance.
4. **Medical terminology explainer.**
5. **Contextual conversations** about an uploaded report.
6. **Medical record organisation** with search and category filters.
7. **Historical report comparison** (matching tests, units, deltas).
8. **Health history and trends** with simple charts and recurring findings.
9. **AI symptom assistant** with emergency red-flag detection.
10. **Medication management**: dose times, taken/missed history, refill reminders, adherence, calendar export.
11. **Family profiles** with consent-based caregiver access.
12. **Children's vaccination management** with the Nigeria routine immunisation guide, due dates and a downloadable record.
13. **Doctor consultation summaries** (downloadable and printable).
14. **A simple home dashboard** that surfaces only what matters today.

Also included: large-text mode, voice input/output (where the browser supports it), offline app shell, and JSON data export.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| App | React 19 + TypeScript + Vite | Fast, typed, small bundle, ideal for a PWA |
| Styling | Tailwind CSS v4 | Consistent design tokens, no custom CSS sprawl |
| PWA | `vite-plugin-pwa` (Workbox) | Installable, offline shell, one config |
| Database / auth / files | Supabase (Postgres, Auth, Storage) with row-level security | No backend to host; family access enforced in the database |
| AI | Groq (`openai/gpt-oss-120b` by default) | Very fast inference, simple OpenAI-compatible API |
| AI proxy | One Vercel serverless function (`api/groq.ts`) | Keeps the Groq key off the browser |
| Offline mode | Device-local backend (IndexedDB + localStorage) | The app still works with no Supabase configured |

### Architecture

```
Browser (PWA) ──► Supabase (auth, Postgres, private files)
     │
     └──────────► /api/groq (Vercel function) ──► Groq API
```

The Groq key lives only in the serverless function's environment. The app never ships it to the browser.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in what you have
npm run dev
```

Without Supabase keys the app runs **local-first**: everything is stored on the device (IndexedDB for files, localStorage for records), so you can explore it immediately. Use **Explore with sample data** on the welcome screen to open a full fictional family in an isolated local demo — no account or email confirmation needed.

### Configure the AI

1. Create a key at [console.groq.com](https://console.groq.com).
2. Put it in `.env.local` as `GROQ_API_KEY=...`.
3. Restart `npm run dev`.

The Vite dev server mounts the same `/api/groq` handler that Vercel deploys, so AI features work locally without the Vercel CLI.

> **Key safety:** never put a Groq key in a `VITE_` variable, and rotate any key that has been pasted into a chat or shared document.

### Connect Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste [`supabase/schema.sql`](supabase/schema.sql), and run it. It creates every table, row-level security policies, and the private `records` storage bucket.
3. Copy the project URL and anon key from **Project Settings → API** into `.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=...
```

4. Restart the dev server. Sign-up now uses Supabase Auth (email and password).

## Deploy

### Vercel (frontend + AI proxy)

1. Push this repo to GitHub.
2. Import it in Vercel. The Vite preset is detected automatically.
3. Add environment variables in **Project Settings → Environment Variables**:
   - `GROQ_API_KEY` (server only)
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. `vercel.json` handles SPA routing, and `api/groq.ts` becomes a serverless function at `/api/groq`.

### Render

You do **not** need Render for this MVP: Supabase replaces the backend, and the only server code is the tiny Groq proxy, which Vercel runs as a function. If you later add long-running jobs (for example push-notification scheduling or bulk document processing), Render is a good home for that worker.

### Supabase

The project itself is hosted by Supabase. Run the schema once per environment.

## Privacy and safety model

- **Family-first:** every record, medicine and reminder belongs to a health profile, not directly to an account.
- **Consent-based access:** in cloud mode, row-level security allows only the owner and invited caregiver emails to read a profile; only owners and caregivers with the caregiver role can write.
- **Private files:** the storage bucket is not public; files are served through short-lived signed URLs.
- **AI boundaries:** only document text and the context you provide are sent for an explanation. Prompts forbid diagnosis, prescribing, and dose changes.
- **Emergency handling:** the symptom assistant has a local red-flag detector (not just the model) that shows an urgent-care warning for emergency-type symptoms.
- **Offline:** the app shell is cached. In local mode all data is offline. In cloud mode the last-read data is cached so saved records stay readable without a connection.

## Project structure

```
api/groq.ts                 Serverless AI proxy (the only backend code)
supabase/schema.sql         Database, RLS policies and storage bucket
scripts/icons.mjs           Generates the PWA icons from the brand mark
src/
  components/               Design system, shell, chat, upload, charts
  context/AppContext.tsx    Session, active profile, data loading
  features/
    auth/ onboarding/ home/
    health/                 Records, report detail, compare, trends, doctor prep
    companion/              Symptom assistant + terminology
    care/                   Medicines, vaccines, visits, reminders
    family/                 Family profiles + caregiver access
    settings/
  lib/
    backend.ts              Supabase adapter + local-first fallback
    ai.ts prompts.ts        Groq client and safety-first prompts
    extract.ts              PDF text + image OCR in the browser
    vaccineSchedule.ts      Nigeria routine immunisation guide
    ics.ts                  Calendar export
    seed.ts                 Fictional sample family
  index.css                Design tokens and base styles
```

## Scripts

```bash
npm run dev       # start the app
npm run build     # typecheck + production build
npm run preview   # preview the production build
npm run icons     # regenerate PWA icons
```

## Design notes

- Warm paper background, deep green brand, generous spacing, and one clear action per card.
- Body text starts at 16px and scales with the **Larger text** setting.
- Focus rings are always visible, touch targets are at least 44px, colour is never the only signal, and motion respects `prefers-reduced-motion`.
- The five destinations (Home, My Health, Companion, Care, Family) mirror the scope document; everything else lives inside them.
