# ProLink

ProLink is a responsive, no-login professional networking demo. It reproduces the core LinkedIn-style experience—feed, profile, network, jobs, messaging, notifications, search, company pages—and adds four premium-style surfaces: profile/post analytics, smart profile strength, a job application tracker, and deterministic people recommendations.

The app opens directly as the fixed demo viewer **Alex Morgan** (`alex@example.com`, user id `1`). There is no sign-in form in the normal flow; the `/login` route redirects to the feed.

A short walkthrough is in [DEMO_GUIDE.md](./DEMO_GUIDE.md).

## Features

### Core networking
- **Feed:** create, edit, delete, repost, react, comment, save and share posts; image upload support.
- **Profiles:** edit headline/bio/location, upload avatar and cover, manage experience, education, skills, projects and certifications, endorse skills.
- **Network:** send/accept/ignore/withdraw connection requests, follow/unfollow people, view connections.
- **Jobs:** search and filter roles, save jobs, apply, withdraw, post a job, browse company pages and follow companies.
- **Messaging:** conversation list, threaded messages, unread counts, read receipts and presence indicators over Socket.IO.
- **Notifications:** reaction, comment, share, connection, endorsement, message and job notifications with filters and mark-read actions.
- **Search:** unified people, posts, jobs and company results.

### Premium-style additions
- **Analytics (`/profile/me`):** live totals for profile views, post impressions, reactions, comments, shares, followers and posts. Weekly engagement and monthly follower-growth charts are clearly labelled as demo estimates derived from real totals.
- **Profile strength (`/profile/me`):** completion score computed from actual profile fields (About, Experience, Education, Skills, Certifications), actionable missing-section buttons, and a most-endorsed-skills list.
- **Application tracker (`/jobs`):** title, company, location, applied date and status for every application. Statuses (`Applied`, `Under Review`, `Shortlisted`, `Interview`, `Rejected`, `Withdrawn`) are persisted through the backend.
- **Smart recommendations (`/network`):** scored from shared skills, similar industries, mutual connections, professional interests and location, with a short “why recommended” line. Zero-score candidates are excluded.

### Demo asset reliability
All seeded avatars, profile covers, company covers, company logos and post illustrations are stored locally under `public/assets/`. No demo image depends on pravatar, Clearbit, Unsplash, Picsum or ui-avatars at runtime. A migration repoints legacy third-party URLs stored in an older local database to the bundled assets on startup.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4, Framer Motion, Axios, Socket.IO client, Lucide icons |
| Backend | Express 5, Socket.IO, Multer, `@neondatabase/serverless`, `@electric-sql/pglite`, optional Vercel Blob |
| Database | Postgres-compatible SQL; Neon in hosted environments, embedded PGlite locally |
| Tooling | ESLint 10, Vite production build, Vite dev proxy, optional Vercel serverless handler |

## Architecture

```text
Browser (React SPA)
  └─ src/lib/api.js ── /api ──┐
  └─ src/lib/socket.js ───────┤
                             ▼
                    Express app (server/app.js)
                      ├─ REST handlers
                      ├─ h() async error wrapper
                      ├─ viewer() demo identity
                      └─ db.js SQL layer
                             ▼
                 Neon Postgres  OR  local PGlite files
                             ▼
                      seedDemoData()
                      localizeDemoAssets()
```

- In development, Vite serves the SPA on `http://localhost:5173` and proxies `/api`, `/uploads` and `/socket.io` to the Express server on `http://localhost:5000` (see `vite.config.js`).
- In production, `npm run build` writes `dist/`; `server/index.js` serves `dist/` and attaches Socket.IO to the same HTTP server.
- `api/index.js` exports the Express app for Vercel serverless deployment. Realtime presence is attached only by `server/index.js`, so REST still works without a socket connection.
- API responses set `Cache-Control: no-store` and ETags are disabled. This prevents bodyless `304` responses from clearing client-side lists on repeat page loads.
- Image uploads use Multer memory storage (4 MB limit). With `BLOB_READ_WRITE_TOKEN` they are stored in Vercel Blob; without it, local uploads are returned as base64 data URLs.

## Folder structure

```text
.
├── api/
│   └── index.js                 # Vercel serverless entry point
├── public/
│   ├── favicon.svg
│   ├── icons.svg
│   └── assets/                  # bundled demo SVGs (no third-party hosts)
│       ├── avatars/
│       ├── covers/
│       ├── logos/
│       └── posts/
├── scripts/
│   └── generate-local-assets.mjs # regenerates the deterministic SVGs
├── server/
│   ├── app.js                   # Express REST API, middleware, upload handling
│   ├── db.js                    # schema, migrations, seed, queries, asset migration
│   ├── index.js                 # HTTP server + Socket.IO + dist static serving
│   └── data/pglite/             # persistent embedded local database
├── src/
│   ├── components/              # shared UI (Avatar, PostCard, panels, tracker, modal…)
│   ├── context/AppContext.jsx   # application state, API calls, socket wiring
│   ├── data/mockData.js         # local helper data for UI fallbacks
│   ├── lib/                     # Axios client and Socket.IO client
│   ├── pages/                   # Home, Profile, Network, Jobs, Messaging, etc.
│   ├── utils/                   # formatters and local preference helpers
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── eslint.config.js
├── index.html
├── package.json
├── vercel.json
└── vite.config.js
```

## Database explanation

`server/db.js` uses one Postgres-compatible query interface with two backends:

1. **Local default (no environment variables required):** `@electric-sql/pglite` stores the database in `server/data/pglite/`. Data written through the UI persists across backend restarts—the directory is not deleted by `npm run server` or `npm run dev`.
2. **Hosted Postgres:** if `DATABASE_URL` (or one of the accepted `POSTGRES_*` aliases) is set, queries go through `@neondatabase/serverless`.

Initialization is additive and idempotent:

- `CREATE TABLE IF NOT EXISTS` for every resource.
- `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` migrations.
- Stable `demo_key` values plus unique indexes let `seedDemoData()` top up missing demo records without duplicating them or deleting user-created data.
- `localizeDemoAssets()` converts legacy seeded third-party image URLs to `/assets/...` paths; user uploads are never touched.
- Demo data includes 20 users, 33 posts, 15 jobs, comments, reactions, follows, connections, notifications, companies and conversations.

## API endpoints

All paths are relative to `/api` (or `${VITE_API_BASE}/api` when a separate API host is configured).

### System and identity
| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Database health probe |
| GET | `/presence` | Currently online user ids |
| GET | `/auth/me` | Full current demo user |
| POST | `/auth/login` | Return the demo viewer |
| POST | `/auth/register` | Return the demo viewer |
| POST | `/auth/logout` | No-op for the no-login demo |

### Users and profiles
| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/users` | Lightweight user list |
| GET | `/users/:id` | Public profile |
| POST | `/users/:id/follow` | Toggle follow |
| GET | `/profile` | Current user's full profile |
| PATCH | `/profile` | Update name/headline/bio/location |
| POST | `/profile/avatar` | Upload profile picture (multipart `avatar`) |
| POST | `/profile/cover` | Upload cover image (multipart `cover`) |
| POST / DELETE | `/profile/experience`, `/profile/experience/:id` | Add/remove experience |
| POST / DELETE | `/profile/education`, `/profile/education/:id` | Add/remove education |
| POST / DELETE | `/profile/skills`, `/profile/skills/:id` | Add/remove skill |
| POST | `/profile/skills/:id/endorse` | Endorse a skill |
| POST / DELETE | `/profile/projects`, `/profile/projects/:id` | Add/remove project |
| POST / DELETE | `/profile/certifications`, `/profile/certifications/:id` | Add/remove certification |

### Posts
| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/posts?limit=&offset=` | Paginated feed |
| POST | `/posts` | Create post (optional multipart `image`) |
| PATCH / DELETE | `/posts/:id` | Edit/delete own post |
| POST | `/posts/:id/repost` | Repost |
| POST | `/posts/:id/react` | Set reaction type |
| POST | `/posts/:id/like` | Toggle like |
| POST / DELETE | `/posts/:id/comments`, `/posts/:postId/comments/:commentId` | Add/delete comment |
| POST | `/posts/:id/save` | Toggle saved post |
| GET | `/posts/saved` | Saved posts |
| POST | `/posts/:id/share` | Share and count shares |

### Connections, messaging and notifications
| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/connections` | Current connections |
| GET | `/connections/requests` | Pending requests |
| POST | `/connections/request` | Send request |
| POST | `/connections/respond` | Accept/ignore request |
| DELETE | `/connections/:userId` | Remove connection |
| GET | `/conversations` | Conversation list |
| POST | `/conversations/start` | Start/open conversation |
| POST | `/conversations/:id/messages` | Send message |
| POST | `/conversations/:id/read` | Mark as read |
| DELETE | `/conversations/:id` | Delete conversation |
| GET | `/notifications` | Notification list |
| POST | `/notifications/read-all` | Mark all read |
| POST | `/notifications/:id/read` | Mark one read |
| DELETE | `/notifications/:id` | Delete notification |

### Companies, jobs and applications
| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/companies` | Company list |
| GET | `/companies/:id` | Company detail |
| POST | `/companies/:id/follow` | Toggle company follow |
| GET | `/jobs` | Job list with companies |
| POST | `/jobs` | Post a job |
| POST | `/jobs/:id/save` | Toggle saved job |
| POST | `/jobs/:id/apply` | Apply to a job |
| POST | `/jobs/:id/withdraw` | Withdraw application |
| GET | `/applications` | Current user's applications |
| PATCH | `/applications/:jobId/status` | Update tracked application status |

### Insights and discovery
| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/analytics` | Real totals, profile strength and labelled demo estimates |
| GET | `/recommendations` | Deterministic scored people suggestions |
| GET | `/search?q=` | Unified people/post/job/company search |

## Installation

Requirements:

- Node.js 20.19+ or 22.12+ (Vite 8)
- npm 10+

```bash
npm install
```

No environment file is needed for the local demo. To customize behavior, copy `.env.example` to `.env` and edit it.

Optional environment variables:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon/Postgres connection string. Omit to use local PGlite. |
| `PGLITE_DATA_DIR` | Local PGlite directory. Defaults to `server/data/pglite`. |
| `BLOB_READ_WRITE_TOKEN` | Enables durable uploaded images in Vercel Blob. |
| `PORT` | Backend port. Defaults to `5000`. |
| `VITE_API_BASE` | Separate API origin; leave empty for same-origin `/api`. |
| `VITE_APP_URL` | Fixed origin used in share links. |

## Running the app

### Development (recommended)

Terminal 1 — backend:

```bash
npm run server
```

Terminal 2 — frontend:

```bash
npm run web
```

Open <http://localhost:5173>. Health check: <http://127.0.0.1:5000/api/health>.

Or run both together:

```bash
npm run dev
```

### Production-style local run

```bash
npm run build
npm run preview
```

Open <http://localhost:5000>; Express serves the built `dist/` folder and the API from the same origin. `npm start` performs the build and starts the server in one command.

### Asset regeneration

The local SVGs are deterministic and committed. If they need to be rebuilt:

```bash
node scripts/generate-local-assets.mjs
```

### Quality checks

```bash
npm run lint
npm run build
```

## Vercel deployment

The repository includes `vercel.json` for SPA rewrites and the `/api/*` serverless handler.

1. Create a Neon Postgres database and set `DATABASE_URL`.
2. Optionally create Vercel Blob storage and set `BLOB_READ_WRITE_TOKEN`.
3. Import the repository with framework preset **Vite**, build command `npm run build`, output directory `dist`.
4. Deploy. The app opens to the feed without login.

On a fresh hosted database, demo data is seeded automatically on first API initialization.

## Limitations

- **No real authentication.** The app intentionally uses a fixed demo viewer. Do not expose it as a production multi-user service without adding auth and per-user authorization.
- **Analytics estimates are labelled.** Profile views and impressions are seeded demo values; weekly/monthly series are derived estimates because the demo has no time-series event tracking. Live DB totals (reactions, comments, shares, followers, posts) are real.
- **Local PGlite is single-process.** It is ideal for local/demo use. Hosted deployments should configure `DATABASE_URL`.
- **Uploads without Vercel Blob are data URLs.** They work in the session/database but are not durable across redeploys; configure Blob for persistent production uploads.
- **No video upload.** The image uploader accepts image files only. The former external demo video is represented by a local animated SVG illustration.
- **Demo logos are stylized.** Local SVG logos are original initials/letter marks, not official brand assets.
- **External website links are informational.** Company websites and project links may point to real or placeholder sites and are not required for the demo.
- **Manual verification only.** There is no automated test suite; verification is performed with API smoke checks, ESLint, the production build and browser walkthroughs.
- **Build-size warning.** Vite reports a chunk over 500 kB. The app builds successfully; code splitting was intentionally not introduced during final preparation.
