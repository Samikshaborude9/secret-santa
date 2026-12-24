> **As built:** storage is local `backend/uploads/` (not R2/S3), the collage studio uses a plain canvas (not Fabric.js), and the repo is two npm projects `backend/` + `frontend/` (not a pnpm monorepo). See `README.md`.

# PRD — SantaCircle

> Technical blueprint for coding agents. Strategy: [product-vision.md](./product-vision.md). Visual tokens: [design.md](./design.md) (never redefine them here). Build order: [product-roadmap.md](./product-roadmap.md).

## 1. Overview

### Product Summary
**SantaCircle** — a cosy Christmas village where teams and friends run Secret Santa privately, reveal who gifted whom on 25 December, and keep the memories. Web app: React SPA + NestJS API + PostgreSQL.

### Objective
Build the MVP defined in product-vision.md § Product Strategy → MVP definition ("Christmas sprint" = Phases 0–4 of the roadmap; Memories and Collage = Phases 5–6).

### Market Differentiation
Not just a draw — the full arc. The implementation must deliver: (a) a *provably private* matching model, (b) a server-enforced time-locked 25 Dec reveal, (c) delight in the two magic moments.

### Magic Moment
1. **Unwrap** (`/events/:id/unwrap`): from tap to name shown < 1.5 s; the name is fetched only after the tap (not preloaded in the page source).
2. **Reveal** (`/events/:id/reveal`): before `revealAt` the API returns **no giver data at all** (HTTP 403 `REVEAL_LOCKED` with only `revealAt`); at/after it returns the giver, guess result and note. Must work correctly across time zones.

### Success Criteria
- Sign-up → event matched < 5 min for an organiser with 10 invitees.
- A pre-reveal API/DB-dump audit shows **no** endpoint returns another user's `recipientId` or any `giverId` (automated test, see FR-040).
- Match of 3–500 participants < 2 s; no self-match; no mutual 2-cycles when n ≥ 3.
- LCP < 2.5 s on 4G mobile for landing and unwrap; snow/animations ≤ 5% CPU idle, off with reduced-motion.
- All P0 features have passing unit/e2e tests.

---

## 2. Technical Architecture

### Architecture Overview
```mermaid
flowchart LR
  B[Browser · React SPA] -->|HTTPS · httpOnly cookie| API[NestJS API]
  B -->|signed upload URL| S3[(Object storage · R2/S3)]
  API --> DB[(PostgreSQL · Prisma)]
  API --> S3
  API --> G[Google OAuth]
  API --> R[Resend · email]
  API --> SC[Scheduler · @nestjs/schedule]
  SC --> DB
  SC --> R
  B -.-> PH[PostHog]
  B -.-> SE[Sentry]
  API -.-> SE
```

### Chosen Stack
| Layer | Choice | Rationale |
|---|---|---|
| Frontend | React + TypeScript (Vite), React Router, TanStack Query, Tailwind CSS + shadcn/ui | Founder's stack; shadcn themed with design.md tokens |
| Backend | NestJS (REST), class-validator, `@nestjs/schedule`, Passport | Founder's stack; guards for privacy rules, cron for reveal |
| Database | PostgreSQL + Prisma | Relational constraints (unique assignments, FK integrity) |
| Auth | Google OAuth 2.0 (`passport-google-oauth20`) → app JWT in httpOnly, SameSite=Lax cookie | Brief requirement; no passwords stored |
| Payments | None (MVP) | Free tier first |
| Analytics | PostHog | Funnels for create → match → unwrap → reveal |
| Email | Resend | Invites, matched, reminders, reveal-day |
| Error tracking | Sentry (web + API) with PII scrubbing | Production visibility |
| Storage | Cloudflare R2 (or S3) via presigned PUT | Photos; avoid proxying bytes through API |
| Motion/UI libs | `motion` (Framer Motion), `canvas-confetti`, `lucide-react`, `react-masonry-css`, Fabric.js (Collage), `lottie-react` (optional) | From brief; Lottie only for mascot loops |

### Stack Integration Guide
**Setup order:** (1) monorepo with `apps/web`, `apps/api`, `packages/shared` (zod/TS types); (2) Postgres + Prisma schema + migration; (3) Google OAuth + cookie JWT; (4) Tailwind theme generated from `docs/design.md` tokens (colors, `rounded`, `spacing`, fonts Fredoka/Nunito/Caveat); (5) feature modules.
**Env vars (api):** `DATABASE_URL`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `WEB_ORIGIN`, `RESEND_API_KEY`, `MAIL_FROM`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_PUBLIC_BASE`, `SENTRY_DSN`, `ASSIGNMENT_ENC_KEY` (if encryption chosen).
**Env vars (web):** `VITE_API_URL`, `VITE_POSTHOG_KEY`, `VITE_SENTRY_DSN`.
**Gotchas:** cookies across domains need `SameSite=None; Secure` if web/api are on different sites — prefer same parent domain (`app.` / `api.`); Google OAuth redirect must be registered per environment; Prisma `BigInt`-free (use `cuid`/`uuid` ids); Fabric.js is client-only — lazy-load the Collage route; set R2 CORS for PUT from the web origin.

### Repository Structure
```
santacircle/
├── apps/
│   ├── web/                      # React SPA
│   │   └── src/
│   │       ├── styles/tokens.css # generated from docs/design.md
│   │       ├── components/ui/    # shadcn primitives themed to tokens
│   │       ├── components/santa/ # Snow, Lights, Mascot, GiftBox, FlipCard, Countdown
│   │       ├── features/         # auth, circles, events, wishlist, reveal, memories, collage
│   │       ├── routes/           # route components
│   │       └── lib/              # api client, query keys, analytics
│   └── api/
│       ├── prisma/schema.prisma
│       └── src/
│           ├── auth/ users/ circles/ groups/ invitations/
│           ├── events/ assignments/ wishlists/ guesses/ notes/
│           ├── reveal/ memories/ collages/ mail/ storage/ scheduler/
│           └── common/ (guards, filters, decorators)
├── packages/shared/              # zod schemas + shared TS types
└── docs/
```

### Infrastructure & Deployment
Web → Vercel. API → Render/Railway/Fly (single container). Postgres → Neon/Supabase. Storage → Cloudflare R2. CI: GitHub Actions — lint, typecheck, unit + e2e (Postgres service), Prisma `migrate deploy` on release. Environments: `local`, `staging`, `prod`.

### Security Considerations
- Privacy-first authorisation: see §3 "Visibility rules". Every read of assignment data goes through one `AssignmentsService` method per allowed view.
- JWT in httpOnly cookie, 15 min access + 30 day refresh rotating token; CSRF: SameSite=Lax + `Origin` check on mutating requests.
- Validate all input with class-validator (whitelist + forbidNonWhitelisted). Rate-limit `@nestjs/throttler` (auth, invites, uploads).
- Uploads: presigned PUT with content-type and ≤ 10 MB constraint; server re-checks object metadata; strip EXIF GPS on client before upload (canvas re-encode) and server flag.
- Invite links: random 128-bit token, hashed in DB, expiring, revocable.
- Sentry `beforeSend` scrubs emails, names, wishlist text, assignment ids; PostHog events carry no names/emails.
- Optional hardening: AES-GCM-encrypt `Assignment.recipientId`/`giverId` columns (`ASSIGNMENT_ENC_KEY`) so a raw DB read doesn't reveal pairs.

### Cost Estimate
Free tiers at MVP volume: Vercel hobby, Neon free, R2 (10 GB free), Resend (3k/mo free), Sentry/PostHog free. Expected < $20/month at 150 Circles.

---

## 3. Data Model

Prisma-style (ids = `String @id @default(cuid())`; all tables have `createdAt`, `updatedAt`).

```prisma
enum CircleType   { COMPANY TEAM FRIENDS FAMILY }
enum MemberRole   { OWNER ADMIN MEMBER }
enum EventStatus  { DRAFT OPEN MATCHED REVEALED CLOSED }
enum InviteStatus { PENDING ACCEPTED REVOKED EXPIRED }

model User {
  id String @id @default(cuid())
  googleId String @unique
  email String @unique
  name String
  avatarUrl String?
  // relations: memberships, participants, wishlistItems, memories ...
}

model Circle {            // "Christmas Village"
  id String @id @default(cuid())
  name String
  type CircleType
  logoUrl String?
  description String?
  slug String @unique
}

model CircleMember {
  circleId String
  userId String
  role MemberRole @default(MEMBER)
  @@id([circleId, userId])
}

model Group {             // "Elf Team" inside a Circle
  id String @id @default(cuid())
  circleId String
  name String
  @@unique([circleId, name])
}

model GroupMember { groupId String  userId String  @@id([groupId, userId]) }

model Invitation {
  id String @id @default(cuid())
  circleId String
  groupId String?
  email String?           // null for link invite
  tokenHash String @unique
  status InviteStatus @default(PENDING)
  expiresAt DateTime
  invitedById String
}

model SecretSantaEvent {  // "Gift Exchange"
  id String @id @default(cuid())
  circleId String
  groupId String?         // null = whole circle
  title String
  budgetMin Int?   budgetMax Int?   currency String @default("INR")
  joinDeadline DateTime
  exchangeDate DateTime?
  revealAt DateTime       // default: 25 Dec 00:00 in `timezone`
  timezone String         // IANA, e.g. "Asia/Kolkata"
  status EventStatus @default(DRAFT)
  matchedAt DateTime?
  revealNotifiedAt DateTime?
  createdById String
}

model Participant {
  id String @id @default(cuid())
  eventId String
  userId String
  confirmedAt DateTime?
  openedAt DateTime?      // when they unwrapped
  @@unique([eventId, userId])
}

model Exclusion {         // optional "don't match A with B" (couples)
  eventId String  participantAId String  participantBId String
  @@id([eventId, participantAId, participantBId])
}

model Assignment {        // PRIVATE. Never returned except via the visibility rules.
  id String @id @default(cuid())
  eventId String
  giverId String          // Participant.id
  recipientId String      // Participant.id
  @@unique([eventId, giverId])
  @@unique([eventId, recipientId])
}

model WishlistItem {
  id String @id @default(cuid())
  eventId String?  userId String
  kind String             // GIFT_IDEA | LIKE | HOBBY | LINK | NOTE
  text String  url String?
}

model Guess {
  id String @id @default(cuid())
  eventId String  participantId String  guessedParticipantId String
  @@unique([eventId, participantId])
}

model GiftNote {          // optional anonymous note from giver, shown at reveal
  id String @id @default(cuid())
  eventId String  giverId String  body String
  @@unique([eventId, giverId])
}

model Memory {            // photo in a Circle's gallery
  id String @id @default(cuid())
  circleId String  eventId String?  groupId String?
  uploaderId String
  kind String             // PHOTO | GIFT_RECEIVED | GIFT_GIVEN | DECOR | TEAM
  storageKey String  width Int  height Int  caption String?
  year Int
}

model Collage {
  id String @id @default(cuid())
  circleId String  createdById String
  title String  layout String  stateJson Json  storageKey String? year Int
}
```

### Visibility rules (the privacy contract)
| Viewer | May read |
|---|---|
| Any user | Their **own** `Assignment` where they are `giver` → only the **recipient** (name + wishlist) |
| Any user, before `revealAt` | Never the `giver` of any assignment, including their own |
| Any user, at/after `revealAt` and event `REVEALED` | The giver of the assignment where they are the **recipient** (only their own Santa) |
| Event admin / Circle admin | Counts, participant list, status flags (`confirmed`, `matched`, `opened`) — **never** pairs, even after reveal (reveal is each person's own) |
| Public / non-member | Nothing |

---

## 4. API Specification

Base `/api/v1`. All routes require the auth cookie unless noted. Errors: `{ "error": { "code": "STRING", "message": "…" } }`.

### Auth
| Method | Path | Notes |
|---|---|---|
| GET | `/auth/google` | Redirect to Google (public) |
| GET | `/auth/google/callback` | Sets cookies, redirects to `WEB_ORIGIN/app` (or saved invite token path) |
| POST | `/auth/logout` | Clears cookies |
| GET | `/me` | `{ id, name, email, avatarUrl }` |
| PATCH | `/me` | `{ name?, avatarUrl? }` |

### Circles, groups, invitations
| Method | Path | Request → Response |
|---|---|---|
| POST | `/circles` | `{ name, type, description?, logoUrl? }` → `Circle` (creator = OWNER) |
| GET | `/circles` | my circles |
| GET | `/circles/:id` | circle + my role + counts |
| PATCH | `/circles/:id` | admin; edit |
| GET | `/circles/:id/members` | list `{ userId, name, avatarUrl, role, groupIds }` |
| PATCH | `/circles/:id/members/:userId` | admin; `{ role }` |
| DELETE | `/circles/:id/members/:userId` | admin or self |
| POST | `/circles/:id/groups` / GET / PATCH `/groups/:gid` / DELETE | admin |
| POST | `/groups/:gid/members` | `{ userId }` (admin) · self-join if open |
| POST | `/circles/:id/invitations` | `{ emails?: string[], groupId?, link?: true }` → `{ invitations[], linkUrl? }` |
| GET | `/invitations/:token` | public preview `{ circleName, inviterName }` |
| POST | `/invitations/:token/accept` | joins circle (+ group) |
| DELETE | `/invitations/:id` | revoke |

### Events & matching
| Method | Path | Notes |
|---|---|---|
| POST | `/circles/:id/events` | `{ title, groupId?, budgetMin?, budgetMax?, currency?, joinDeadline, exchangeDate?, revealAt?, timezone }` |
| GET | `/circles/:id/events` · GET `/events/:eid` | event + my participant status; **no assignment data** |
| PATCH | `/events/:eid` | admin; only while `DRAFT`/`OPEN` |
| POST | `/events/:eid/open` | DRAFT → OPEN, sends invites to eligible members |
| POST | `/events/:eid/join` · `/leave` | participant (before deadline/match) |
| GET | `/events/:eid/participants` | `{ userId, name, avatarUrl, confirmed, matched?, opened? }` (no pairs) |
| PUT | `/events/:eid/exclusions` | admin; `{ pairs: [[pid, pid]] }` |
| POST | `/events/:eid/match` | admin; requires ≥ 3 confirmed; idempotent-safe (409 if already matched) → `{ matchedCount }` |
| POST | `/events/:eid/rematch` | admin; only before anyone has opened (`openedAt` all null) |

### Assignment (private)
| Method | Path | Response |
|---|---|---|
| GET | `/events/:eid/my-assignment/status` | `{ matched: boolean, opened: boolean }` — no names |
| POST | `/events/:eid/my-assignment/unwrap` | marks opened; returns `{ recipient: { participantId, name, avatarUrl }, wishlist: WishlistItem[] }` (**giver only**) |
| GET | `/events/:eid/my-assignment` | same payload, only after unwrap |

### Wishlist, guess, note
| Method | Path | Notes |
|---|---|---|
| GET | `/me/wishlist` · POST · PATCH `/:id` · DELETE | my items |
| GET | `/events/:eid/my-recipient/wishlist` | giver's view of recipient's list |
| PUT | `/events/:eid/my-guess` | `{ guessedParticipantId }` allowed until `revealAt`; GET returns own guess only |
| PUT | `/events/:eid/my-gift-note` | `{ body ≤ 280 }` allowed until `revealAt` |

### Reveal (25 Dec)
| Method | Path | Response |
|---|---|---|
| GET | `/events/:eid/reveal` | Before `revealAt`: **403** `{ error:{ code:"REVEAL_LOCKED" }, revealAt }`. At/after: `{ giver:{ name, avatarUrl }, guess:{ guessedName, correct }|null, note:string|null }` — the viewer's *own* Santa only. Sets `revealOpenedAt`. |
| POST | `/events/:eid/reveal/thank` | `{ message? }` → emails/notifies giver (anonymous until they've also revealed; giver already knows) |
| POST | `/events/:eid/admin/reveal-now` | admin; moves `revealAt` to now (only if explicitly enabled on the event, default off) |

### Memories & collage
| Method | Path | Notes |
|---|---|---|
| POST | `/circles/:id/memories/upload-url` | `{ contentType, size }` → `{ uploadUrl, storageKey }` |
| POST | `/circles/:id/memories` | `{ storageKey, kind, eventId?, groupId?, caption?, width, height }` |
| GET | `/circles/:id/memories?year=&eventId=&groupId=&cursor=` | paged, masonry order |
| DELETE | `/memories/:mid` | uploader or admin |
| POST | `/circles/:id/collages` | `{ title, layout, stateJson, memoryIds[] }` + `PUT` png upload url flow |
| GET | `/circles/:id/collages` · GET `/collages/:cid` · DELETE | |

---

## 5. User Stories

- **US-1** As Priya, I sign in with Google so I don't create another password. *AC:* new user created on first login; returns to intended page.
- **US-2** As Priya, I create a Company Circle and invite people by email or link. *AC:* creator is OWNER; invite email delivered; link works once accepted and joins me to the Circle.
- **US-3** As Priya, I create a Secret Santa for the Dev group with a budget and dates. *AC:* event visible to eligible members; deadline enforced.
- **US-4** As Priya, I match everyone with one click and cannot see who got whom. *AC:* ≥ 3 confirmed; everyone has exactly one recipient and one giver; no self; no pair swap for n ≥ 3; admin UI shows only "Matched ✓ / Opened ✓".
- **US-5** As Rohan, I unwrap my gift and see whom to gift and what they like. *AC:* gift animation (skippable); name + wishlist shown; opening recorded.
- **US-6** As Rohan, I write a "Dear Santa" wishlist. *AC:* up to 20 items, links validated; visible only to my Santa.
- **US-7** As Rohan, I guess who my Santa is. *AC:* one guess; editable until reveal; hidden from others.
- **US-8** As Rohan, on 25 Dec I open a card and see who gifted me. *AC:* locked before `revealAt` (no data in response); after: giver name, guess result, optional note; email sent at `revealAt`.
- **US-9** As a member, I upload photos to Memories. *AC:* JPG/PNG/WebP ≤ 10 MB; appear in masonry; filter by year/event.
- **US-10** As a member, I make a collage. *AC:* pick 2–9 photos; choose layout/frame/stickers; download PNG; saved to Circle.

---

## 6. Functional Requirements

| ID | Requirement | Pri |
|---|---|---|
| FR-001 | Google OAuth sign-in/out; cookie session; `/me` | P0 |
| FR-002 | Create/edit Circle with type COMPANY/TEAM/FRIENDS/FAMILY, name, logo, description | P0 |
| FR-003 | Roles OWNER/ADMIN/MEMBER with guards | P0 |
| FR-004 | Email + shareable-link invitations; accept flow incl. login redirect | P0 |
| FR-005 | Groups (teams) inside a Circle; members can belong to several | P1 |
| FR-010 | Create event: title, scope (circle/group), budget, join deadline, exchange date, reveal date (default 25 Dec 00:00), timezone | P0 |
| FR-011 | Participants join/confirm/leave until deadline or match | P0 |
| FR-012 | Admin exclusions (do-not-match pairs) | P1 |
| FR-020 | Matching: Sattolo single-cycle shuffle; retry (≤ 200 attempts) honouring exclusions; fail with `MATCH_IMPOSSIBLE` message if none | P0 |
| FR-021 | Matching runs in one DB transaction; event → MATCHED; unique constraints prevent duplicates | P0 |
| FR-022 | Rematch allowed only if no participant has opened | P1 |
| FR-030 | Unwrap flow: animation, recipient + wishlist, `openedAt` | P0 |
| FR-031 | Wishlist CRUD ("Dear Santa" letter UI) | P0 |
| FR-032 | Guess-your-Santa | P1 |
| FR-033 | Anonymous gift note from giver (≤ 280 chars) | P1 |
| FR-040 | **Privacy tests:** automated e2e asserts no endpoint returns another user's pair or any giver pre-`revealAt`, incl. admin and circle owner | P0 |
| FR-041 | Reveal endpoint time-locked server-side using `revealAt` (never client time) | P0 |
| FR-042 | Flip-card reveal page with locked/countdown, guess result, note, thank-you, share-to-memories | P0 |
| FR-050 | Emails: invitation, event open, matched ("your gift is ready"), 3-day-before reminder, reveal-day | P0 |
| FR-051 | Scheduler (every 5 min): send reveal emails once when `now ≥ revealAt` (`revealNotifiedAt`), set status REVEALED; send deadline reminders | P0 |
| FR-060 | Memories upload via presigned URL; masonry gallery; filters year/event/group | P1 |
| FR-061 | Collage studio: 4 layouts, frames, sticker set, text; export PNG; save to Circle | P1 |
| FR-070 | Landing page with hero, countdown to 25 Dec, snow, lights, sleigh; reduced-motion respected | P0 |
| FR-071 | Dashboard "Santa's Workshop" (Villages, Elf Teams, Gift Exchanges, Memories) | P0 |
| FR-072 | Mascot empty/loading/error states and Santa-voice toasts | P1 |
| FR-080 | Past-years history: events and memories by year on Circle page | P2 |

---

## 7. Non-Functional Requirements

- **Performance:** LCP < 2.5 s (4G, mid-range phone); API p95 < 300 ms (non-upload); match 500 participants < 2 s.
- **Accessibility:** WCAG 2.2 AA; keyboard operable gift/flip card (Enter/Space); `prefers-reduced-motion` disables snow, sleigh, wiggle and replaces unwrap/flip with fade; touch targets ≥ 44 px; visible focus ring; colour never the only signal.
- **Security/privacy:** see §2 Security and §3 Visibility rules; GDPR-style delete-my-data (account deletion removes wishlist, guesses, notes; anonymises memories).
- **Reliability:** reveal emails exactly-once (idempotent flag); Postgres daily backups.
- **Scalability:** target 5k users / 500 Circles; stateless API.
- **Mobile:** all flows usable at 360 px width; bottom tab nav.
- **Browser support:** last 2 versions of Chrome, Safari, Edge, Firefox.
- **Asset budget:** hero/art in SVG or WebP; images ≤ 150 KB; JS initial ≤ 200 KB gz (Fabric.js lazy).

---

## 8. UI/UX Requirements

Use `docs/design.md` tokens and `docs/design.html` as the visual reference. Nav: Home · Circles · Santa · Memories · Me (pill on desktop, bottom tabs on mobile). Copy lives in `apps/web/src/lib/copy.ts`.

| Screen | Route | States |
|---|---|---|
| Landing | `/` | Hero w/ Santa, lights, snow, sleigh (occasional), countdown, CTAs "Create your Secret Santa" / "Join a circle"; how-it-works 3 steps; privacy promise; footer |
| Sign in | `/login` | Google button; error: "A snowdrift got in the way" |
| Dashboard (Santa's Workshop) | `/app` | Cards: Villages, Elf Teams, Gift Exchanges, Memories; empty state with snowman; next-action banner ("Unwrap your gift", "Reveal in 22 days") |
| Create Circle | `/app/circles/new` | Type picker (Company/Team/Friends/Family cards), name, logo |
| Circle home | `/app/circles/:id` | Tabs: Overview · Members · Elf Teams · Exchanges · Memories · History |
| Invite | modal | Emails chips + copy-link; "letter flies" micro-animation |
| Create/Edit event | `/app/circles/:id/events/new` | Title, scope, budget, deadlines, reveal date (default 25 Dec), exclusions (advanced) |
| Event (organiser) | `/app/events/:id` | Participant list with Joined/Waiting/Matched/Opened chips; "Match" button + confirm dialog; **no pairs shown** |
| Event (participant) | `/app/events/:id` | Status timeline; wishlist; guess; gift note; "Unwrap your gift" |
| Unwrap | `/app/events/:id/unwrap` | Wrapped gift → lid pops + confetti → gift tag with name → "View wishlist"; skip link; reduced-motion = fade |
| Wishlist | `/app/me/wishlist` | "Dear Santa" letter layout; add item (idea/link/hobby/budget idea) |
| Guess | in event page | Avatar grid, lock-in guess |
| Reveal | `/app/events/:id/reveal` | **Locked** (countdown, lock icon) → **Day** (flip card) → **After** (note, thank-you, share to memories); wrong guess message is kind |
| Memories | `/app/circles/:id/memories` | Masonry; upload (drag/drop, mobile camera); filters; empty snowman "Waiting for Christmas memories!" |
| Collage studio | `/app/circles/:id/collage` | Photo tray, layout picker, frames/stickers, canvas (Fabric.js), download, save |
| Profile | `/app/me` | Name, avatar, sign out (Santa waves goodbye) |

**Required states for each data screen:** loading (elf skeleton), empty (snowman), error (retry), populated, and offline/slow (toast). 

Micro-interactions (from brief): login → Santa waves; create circle → village appears; invite → letter flies; join team → elf celebration; create event → gift boxes appear; reveal → unwrap + confetti; upload → photo slides into scrapbook; collage → pieces assemble; logout → Santa waves goodbye. All gated by `useReducedMotion()`.

---

## 9. Auth Implementation

1. `GET /auth/google` → Passport Google strategy (`scope: ['profile','email']`).
2. Callback: upsert `User` by `googleId`; issue access JWT (15 min) and refresh token (30 d, stored hashed in DB, rotated) as httpOnly cookies; redirect to stored `returnTo` (validated against allow-list) — invite accept URLs use this.
3. `JwtAuthGuard` global; `@Public()` for landing-related and invite-preview routes.
4. `CircleRoleGuard(role)` and `EventAdminGuard` read membership from DB each request.
5. Logout clears cookies and revokes refresh token.
6. Frontend: TanStack Query `useMe()`; route guard redirects to `/login?returnTo=…`.

## 10. Payment Integration
None in MVP. Out of scope; design leaves room for a `plan` field on `Circle` later.

---

## 11. Edge Cases & Error Handling

| Case | Behaviour |
|---|---|
| Fewer than 3 confirmed participants | Match disabled; message "Santa needs at least 3 helpers" |
| Matching impossible with exclusions | `MATCH_IMPOSSIBLE` → admin sees which constraint blocks (names allowed for exclusion pairs only) |
| Participant leaves after match | Block; admin must rematch (only if nobody has opened), else admin contacts them; documented flow |
| Someone joins after match | Not allowed; late-join creates "waitlist" (P2) |
| Rematch after someone unwrapped | Rejected `REMATCH_LOCKED` |
| Invite email already a member | Silent success; no duplicate |
| Expired/revoked invite token | Friendly page + "ask the organiser for a new link" |
| Reveal opened early | 403 `REVEAL_LOCKED`; no data; UI shows countdown. Client clock changes irrelevant |
| `revealAt` passed but scheduler late | Reveal endpoint still unlocks (time-based, not job-based); email catches up |
| Time zones | `revealAt` stored UTC; event `timezone` used only for display and default (Dec 25 00:00 local) |
| User deleted account pre-reveal | Their Santa's reveal shows "A mystery elf (account removed)" |
| Giver never unwrapped | Reveal still works; "opened" has no effect on reveal |
| Duplicate emails/ids | Unique constraints; 409 mapped to friendly copy |
| Upload too large / bad type | Rejected before upload; toast with limits |
| Image upload partial failure | Orphan cleanup job (daily) removes unlinked storage keys |
| Offline/slow | Optimistic UI for wishlist, retry for uploads |
| Privacy audit failure | CI blocks merge (FR-040) |

---

## 12. Dependencies & Integrations
Google Cloud OAuth client; Resend domain verification (SPF/DKIM); Cloudflare R2 bucket + CORS; Vercel; Neon/Postgres; PostHog; Sentry. Packages: `@nestjs/*`, `@prisma/client`, `passport-google-oauth20`, `passport-jwt`, `class-validator`, `class-transformer`, `@nestjs/throttler`, `@nestjs/schedule`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `resend`, `zod`; web: `react-router-dom`, `@tanstack/react-query`, `tailwindcss`, `shadcn/ui`, `motion`, `canvas-confetti`, `lucide-react`, `react-hook-form`, `zod`, `react-masonry-css`, `fabric`, `@sentry/react`, `posthog-js`; tests: `vitest`, `@testing-library/react`, `supertest`, `playwright`.

## 13. Out of Scope
Anonymous chat, AI gift suggestions, video, voting/awards, payments, native apps, other SSO, localisation, public Circles, gift-shipping/e-commerce, mobile push.

## 14. Open Questions (for the founder)
1. **Currency/region default:** INR or USD? (PRD assumes INR as default, configurable.)
2. **Assignment encryption:** encrypt pair columns at rest (stronger trust story, slightly more complex)? Recommended: yes.
3. **Admin early reveal:** allow organiser to move reveal earlier? Recommended: off by default, event-level toggle.
4. **Late joins** after matching — allow "waitlist" or lock hard? Recommended: lock hard for MVP.
5. **Christmas-sprint scope:** with 22 days to 25 Dec, confirm shipping Phases 0–4 first, and Memories/Collage immediately after (they matter on/after 25 Dec).
6. **Hosting choices:** confirm Vercel + Render + Neon + R2 (or your usual Azure/AWS).
7. **Domain & sender email** for Resend (e.g. `santacircle.app`).
