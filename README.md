# Cadence — HKDSE English Speaking Practice

A web platform for **HKDSE English Paper 4 (Speaking)** practice, with a **longitudinal progress profile** that grows with every session.

Three things, demoable end-to-end:

1. **1-on-1 exam room** — a realistic Paper 4 group discussion with an AI study partner: preparation time, a 10-minute timed discussion, and push-to-talk turn taking (the active speaker is highlighted).
2. **AI examiner** — scores each speaker on the four official DSE domains (Pronunciation & Delivery · Communication Strategies · Vocabulary & Language Patterns · Ideas & Organisation), pinpointing specific sentences as "what went well / what went wrong", citing the marking-scheme descriptors, and showing a speaking-capability pentagon.
3. **Adaptive Learning Path** — every session feeds one student profile. Student and teacher dashboards show vocabulary range, fluency, and grammar accuracy trending over time.

> **Runs with zero API keys.** Video/speech fall back to a simulated room, and scoring uses a built-in heuristic examiner. Add keys to go live (see below).

---

## Quick start

Requires **Node.js 18+** and **npm**.

```bash
npm install
cp .env.example .env        # Windows PowerShell:  Copy-Item .env.example .env
npx prisma generate         # generate the Prisma client
npm run db:push             # create the local SQLite database
npm run db:seed             # seed 12 weeks of sample history
npm run dev                 # http://localhost:3000
```

Open **http://localhost:3000**. Already set up? Just `npm run dev`. To reset to clean sample data: `npm run db:reset`.

### Walkthrough
1. **Landing** (`/`) — overview; the hero chart is a seeded student's band trajectory.
2. **Practice** (`/practice`) — pick a discussion card → **Enter exam room**.
3. **Room** (`/room/[id]`) — read the question during prep, then a 10-minute discussion. Press **Speak** to take your turn; the AI partner responds. End any time with the hang-up button → you're taken to the feedback report.
4. **Report** (`/sessions/[id]`) — per-speaker DSE scores, pinpointed sentence feedback, marking-scheme descriptors, and the speaking pentagon.
5. **My progress** (`/dashboard`) — the longitudinal profile.
6. **Teacher** (`/teacher`) — class roster, trends, and students flagged for attention.

Demo student: **Wong Ka Yan** (the richest history).

---

## Going live (optional)

Fill any of these in `.env`. **Anything left blank stays mocked**, so the app always runs.

| Service | Env vars | Purpose |
|---|---|---|
| **LiveKit** | `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `NEXT_PUBLIC_LIVEKIT_URL` | Real WebRTC video |
| **Anthropic** | `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | AI examiner: DSE rubric scoring + written feedback |
| **Deepgram** | `DEEPGRAM_API_KEY` | Per-speaker speech-to-text |

These calls run **server-side**, so end-user access depends on where you host, not on a provider's consumer signup region. The scoring layer is provider-agnostic (`src/lib/scoring/`): a real provider is used when its key is present, otherwise a deterministic mock scorer.

---

## Tech stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4** + an in-repo component set
- **Prisma 6 + SQLite** (swap to Postgres via `provider` + `DATABASE_URL`)
- **Recharts** for trend/radar charts

## Project structure

```
src/
  app/          routes (landing, dashboard, students, sessions, teacher, practice, room, api)
  components/   UI primitives, charts, dashboards, the exam room
  lib/
    dse.ts      the four DSE domains, band scale, colour tokens
    scoring/    provider-agnostic scorer + sentence-level annotation + metrics
    queries.ts  server-side data access for the dashboards/reports
    demo.ts     discussion-transcript generator
    topics.ts   HKDSE discussion topic bank
prisma/
  schema.prisma data model (longitudinal profiles)
  seed.ts       sample-data seed
```

## Scripts

| Script | Does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm run start` | Production build / serve |
| `npm run db:push` | Sync schema → SQLite |
| `npm run db:seed` | Seed sample data |
| `npm run db:reset` | Wipe + reseed |
| `npm run db:studio` | Prisma Studio |

## Out of scope (for now)

Multi-exam support (IELTS/TOEFL/Cambridge) and the full teacher assignment/class-management suite are not built yet. The data model and scoring layer are structured to accommodate both.
