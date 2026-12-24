# Product Vision — SantaCircle

> Strategy, audience and brand. Visual design lives in [design.md](./design.md) / [design.html](./design.html). Inputs: [VISION.md](./VISION.md).

---

## 1. Vision & Mission

**Vision.** Every group that gifts together gets to feel the thrill of the draw, the warmth of the reveal and the joy of looking back — every Christmas.

**Mission.** Make Secret Santa effortless for the organiser, private for everyone, and unforgettable for the person unwrapping it: **Organise → Celebrate → Remember.**

**Founder's why.** Paper chits are charming but leaky, unfair and forgotten by January. We keep the charm and remove the chores.

**Core values (specific and testable)**

1. **Secrets stay secret.** No screen, email, URL or API response exposes a giver before the reveal — not even to admins. If a feature would require it, we don't build it.
2. **One magical moment beats ten features.** We polish the unwrap and the 25 Dec reveal before adding anything else.
3. **Cute, never in the way.** Decoration never covers a button, form or table; motion is optional and skippable.
4. **Anyone, anywhere.** A company, a college hostel or a family WhatsApp group can start in under two minutes, on a phone.
5. **Memories outlive the season.** Photos and collages belong to the Circle and are there next December.

---

## 2. User Research

### Primary persona — Priya, the organiser
- 29, people-ops coordinator at a 60-person product company; also "the Christmas person" in her friend group.
- **Goals:** run it fairly, make everyone feel included, not be blamed for leaks or duplicates, finish in 15 minutes.
- **Frustrations:** chasing replies on WhatsApp; someone draws themselves; knows everyone's match (awkward); no one remembers wishlists or the budget.
- **Success:** "Everyone got a match, nobody asked me who has whom, and the reveal made people squeal."

### Secondary personas
- **Rohan, the participant** (developer, 26) — joins from an emailed link on his phone, wants to set a wishlist in a minute and know the budget.
- **Meera, the friend-group host** (college/family) — no company; needs a free, link-based, non-corporate flow.
- **Arjun, remote teammate** — can't be in the office draw; needs a digital way to take part and receive a gift by post.

### Jobs to be done
- When I'm organising a gift exchange, I want matching done fairly and privately, so I can enjoy it too.
- When I'm matched, I want a thoughtful hint of what my person likes within a budget, so I don't buy something dull.
- When Christmas comes, I want to find out who gifted me in a fun way, so the exchange ends with a smile.
- When it's over, I want the photos in one place, so we can look back next year.

### Pain points → how SantaCircle answers
| Pain | Answer |
|---|---|
| Organiser sees everything | Matches are visible only to the giver; admins see status ("matched / not yet opened"), never pairs |
| Self-draws and mutual swaps | Single-cycle shuffle: no self-match, no A↔B pair for ≥ 3 people, optional "don't match" exclusions |
| Who's gifting what? Budget? | Wishlist ("Dear Santa") + admin-set budget on the event |
| Anticlimactic reveal | 25 Dec flip-card reveal + guess-your-Santa |
| Photos get lost | Circle-level Memories gallery and collage studio, kept across years |

### Current alternatives
Paper chits, spreadsheets, WhatsApp draws, Elfster / DrawNames / MySanta-style draw tools. They solve "who gifts whom" and stop there.

### Key assumptions to validate
1. Organisers will trust an app with who-got-whom *if* even they cannot see it. *(Test with Priya's office.)*
2. Participants will log in with Google just to see a name. *(Measure drop-off between invite and Google sign-in.)*
3. People will upload photos after Christmas without a nudge. *(Reveal-day email + "Share to Memories" prompt.)*
4. A reveal-day moment is a reason to return on 25 Dec. *(Measure reveal opens on 25 Dec.)*
5. Blind spot: the draw is a one-off event each year — retention depends on yearly Circles and memories, not daily use.

### User journey (organiser → participant → reveal)
1. Priya signs in with Google → creates "ABC Technologies" (Company) → adds Dev, HR, Marketing groups.
2. Invites by email/link → members join and (optionally) pick a group.
3. Priya creates the "Dev Team Secret Santa": budget, join-by date, gift-exchange date, reveal date (default 25 Dec).
4. Participants confirm; deadline passes; Priya taps **Match**. Elves "prepare" the draw.
5. Each person gets an email → opens → **unwraps** their recipient → reads their wishlist.
6. (Optional) Guess your Santa. Everyone gifts anonymously, with an optional note.
7. **25 Dec 00:00:** reveal opens → flip card → "Your gift came from Karan" (+ guess result) → say thanks.
8. Everyone uploads photos → builds a collage → saved to the Circle's Memories for 2026.

---

## 3. Product Strategy

### Principles
1. Privacy is the product. 2. Two-minute start. 3. Moments over menus. 4. Mobile first. 5. Reduced-motion friendly. 6. Free to run a basic exchange.

### Differentiation
Draw tools end at the draw. SantaCircle owns the whole arc — private matching, wishlists, the Christmas-day reveal and the yearly memory gallery — in a design people want to open.

### Magic moments
- **Moment 1 — Unwrap:** a wrapped gift wiggles; tap; lid pops; confetti; name appears on a gift tag; "View wishlist".
- **Moment 2 — Reveal (25 Dec):** locked countdown → (optional guess) → flip card revealing the giver, guess result, an anonymous note, "Say thank you", "Share to Memories".
Both must work in the MVP.

### MVP definition

**In scope (the "Christmas sprint")**
- Google login, profile
- Circles (Company / Team / Friends / Family), groups, email + link invitations
- Secret Santa events: participants, budget, dates, reveal date; fair matching; private unwrap
- Wishlists ("Dear Santa") visible to the giver only
- Email: invite, matched, 3-day reminder, reveal-day
- **25 Dec reveal** with server-enforced timing, optional guess, optional anonymous gift note
- Memories gallery: upload photos, masonry view, filter by year/event
- Collage studio **lite**: pick 2–9 photos, 4 layouts, frames/stickers, download PNG

**Explicitly out of scope (MVP)**
Anonymous two-way chat, AI gift suggestions, video upload, voting/awards, payments, native apps, SSO beyond Google, multi-language, public Circles.

### Feature priority (MoSCoW)
- **Must:** Google auth; Circles + invites; Events; fair, private matching; unwrap; wishlist; reveal on 25 Dec; email notifications.
- **Should:** Groups inside Circles; guess-your-Santa; gift note; Memories gallery; collage lite; exclusions (e.g. couples).
- **Could:** Gift-reveal animations beyond flip card; yearly history; Christmas event pages; dark-mode.
- **Won't (now):** AI gifting, anonymous chat, voting, payments.

### Core flows
Sign in → Create Circle → Invite → Create event → Match → Unwrap → Wishlist → (Guess) → Reveal 25 Dec → Memories → Collage.

### Success metrics
| Metric | Target (first season) |
|---|---|
| Circles that complete a matched event | ≥ 15 |
| Invite → joined | ≥ 70% |
| Matched participants who unwrap | ≥ 85% |
| Participants who open the 25 Dec reveal within 48h | ≥ 70% |
| Circles with ≥ 1 memory uploaded | ≥ 30% |
| Privacy incidents (a giver exposed pre-reveal) | **0** |

### Risks
| Risk | Mitigation |
|---|---|
| **Time: 22 days to 25 Dec** | Ship Phases 0–4 first (the "Christmas sprint"); gallery/collage can land after Dec 25 for "Memories" |
| Trust: admin could read the DB | Admin UI/API never returns pairs; document it; consider encrypting assignment rows with an app key (see PRD open questions) |
| Seasonality | Yearly Circles, past-years gallery, an off-season "Birthday Santa"/"Summer Santa" later |
| Dependency on Google login | Accept for MVP; add email magic link later |
| Photo storage cost/abuse | Size limits, image compression, per-Circle quota |
| Reveal time-zone confusion | Event has an explicit time zone; reveal evaluated server-side |

---

## 4. Brand Strategy

**Positioning.** For teams and friends who want a Secret Santa that is fair and private, SantaCircle is the cosy Christmas-village gift-exchange app that makes the reveal the best part of the holiday — unlike draw tools that only give you a name.

**Personality.** The head elf: cheerful, tidy, trustworthy, slightly cheeky.

**Voice & tone — DO / DON'T**

| Situation | DO | DON'T |
|---|---|---|
| Welcome | "Ho ho ho! Welcome back, Maya." | "Authentication successful." |
| Matching | "The elves are preparing your gift exchange…" | "Processing assignments." |
| Error | "A snowdrift got in the way. Try again?" | "Error 500." |
| Privacy | "Only you can see this. Shh! 🤫" | Over-explaining encryption |
| Reveal | "Your gift came from… Karan!" | "Giver: Karan Patel." |
| Empty gallery | "Waiting for Christmas memories!" | "No items." |

**Messaging framework**
- *Headline:* Make Christmas a little more magical.
- *Subhead:* Bring your team together, swap surprises and keep the memories.
- *Pillars:* Organise (matching in minutes) · Celebrate (private unwrap + wishlist) · Remember (reveal + scrapbook).

**Elevator pitches**
- **5s:** Secret Santa that's private, fun and remembered.
- **30s:** SantaCircle lets your team or friends run Secret Santa online — fair private matching, wishlists, a big reveal of who gifted you on 25 December, and a shared photo scrapbook you can come back to every year.
- **2min:** Everything in 30s, plus: Circles for companies, teams, families and friends; admins can't see who got whom; the Dec 25 flip-card reveal with a guessing game; a collage studio with Christmas frames; and a permanent gallery.

**Competitive narrative.** Others give you a name. We give you a ritual.
