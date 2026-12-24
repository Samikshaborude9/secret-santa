# Vision — SantaCircle

> Captured by the Product Planner skill. This file is the source of truth for
> generating product-vision.md, prd.md, and product-roadmap.md. Edit it directly
> and re-run the Product Planner to regenerate downstream documents.

**Created:** 2026-12-03
**Updated:** 2026-12-03

## Founder

- **Name:** Samiksha Borude
- **Expertise:** Full-stack software development (React, TypeScript, NestJS, PostgreSQL/Prisma) in a company-software setting
- **Background:** Works inside an office where Secret Santa is run with paper chits, and saw how clumsy, leaky and forgettable it is. Wants to turn the tradition into a delightful, private, repeatable digital experience that also keeps the memories. (Suggested from the brief; edit freely.)

## Purpose

- **Who you help:** Offices, teams, colleges, families and friend groups who run a yearly Secret Santa gift exchange — and the organiser (HR manager, team lead, friend) who has to run it.
- **Problem you solve:** Paper-chit or spreadsheet Secret Santa is manual, can leak who-got-whom, forgets wishlists and budgets, has no real "reveal" moment, and the photos/memories scatter across chats and are lost by next year.
- **Desired transformation:** From a chore-filled, awkward draw to a private, automated, magical gift exchange that ends with an emotional "who was your Santa?" reveal on 25 December and a permanent scrapbook of memories to revisit every year.
- **Why you:** A working full-stack developer with direct, first-hand experience of the office tradition and the exact stack needed to build it.

## Product

- **Name:** SantaCircle
- **One-liner:** SantaCircle is a cosy Christmas village where teams and friends run Secret Santa privately, then reveal who gifted whom on 25 December and keep the memories forever.
- **How it works:** Sign in with Google, create a Circle (Company, Team or Friends group), invite people by email or link, create a Secret Santa event with budget and dates, and let the elves match everyone. Each person privately unwraps who they are gifting, adds a "Dear Santa" wishlist, and on 25 Dec the app reveals who their own Secret Santa was. Everyone then shares photos to the Circle's Memories gallery and makes Christmas collages.
- **Key capabilities:**
  - Google sign-in, Circles (Company / Team / Friends / Family) with sub-groups and email/link invites
  - Fair, private random matching (nobody gets themselves; no one, including admins, can see others' matches)
  - Unwrap-your-gift reveal, "Dear Santa" wishlists, budgets and deadlines with email reminders
  - 25 December "Who was your Secret Santa?" reveal with optional guess-your-Santa game
  - Memories gallery and a collage studio with Christmas frames and stickers
- **Platform:** web
- **Market differentiation:** Generic Secret Santa draw tools stop at "here is your name". SantaCircle covers Organise → Celebrate → Remember: a cute branded experience, a real reveal moment for the receiver on Christmas Day, and a permanent yearly memory gallery inside the same Circle.
- **Magic moment:** Two moments. (1) Tapping a wrapped gift and seeing the name you're gifting appear with confetti. (2) On 25 December, opening the card that reveals who your Secret Santa was — and whether you guessed right.

## Audience

- **Primary user:** Priya, 29, HR / people-ops coordinator (or a team lead) at a 30–200 person company who organises the annual office Secret Santa and wants it fair, private and fun without chasing people.
- **Secondary users:**
  - Employees / team members who just want to join, set a wishlist and enjoy the reveal
  - College groups, friend circles and families running their own exchange
  - Remote or hybrid teams who can't do a physical chit draw
- **Current alternatives:** Paper chits in a bowl, Excel/Google-Sheet shuffles, WhatsApp-group draws, and generic tools such as Elfster, DrawNames and MySanta.
- **Frustrations:** Organiser sees everything or has to trust a spreadsheet; someone draws themselves; no budget/wishlist in one place; the "reveal" is an anticlimactic message; photos get lost; everything restarts from scratch next year.

## Business

- **Revenue model:** freemium
- **90-day goal:** 15 real Circles run a full Secret Santa through the 25 Dec reveal, ≥ 70% of participants open their reveal, and ≥ 30% of Circles upload memories.
- **6-month vision:** Past-years history and recurring yearly Circles, 150+ Circles, optional paid tier (larger groups, branded Circles, collage downloads without watermark) and a seasonal marketing page that returns every November.
- **Constraints:** Solo developer, part-time; Secret Santa is highly seasonal (a hard 25 Dec deadline — today is 3 Dec 2026, 22 days away); low budget (< $50/month on free tiers); must be easy to use on mobile.
- **Go-to-market:** Start in the founder's own office and friend circles; share a link-based "Create your Secret Santa" landing page in HR/people-ops and college communities, with shareable collages that carry the SantaCircle watermark as organic growth.

## Brand Voice

- **Personality:** The cheerful head elf — warm, playful, a little mischievous, and reliable about the details.
- **Tone of voice:** Short, warm, festive, plain language; Christmas puns only where they don't slow the user down. Example success: "Ho ho ho! Your wishlist is with Santa." Example loading: "The elves are preparing your gift exchange…" Example error: "Oh no, a snowdrift got in the way. Try again?"

> Visual identity (mood, anti-patterns, design tokens) is deliberately not
> captured here — it lives in docs/design.md, generated by the Design System
> skill from image references.

## Tech Stack

- **App type:** web
- **Frontend:** React + TypeScript (Vite) with Tailwind CSS and shadcn/ui — the founder already works in React/TS, shadcn is easily themed to the SantaCircle tokens
- **Backend:** NestJS — the founder's existing backend stack; modules, guards and scheduled jobs fit the rules around private assignments and the 25 Dec reveal
- **Database:** PostgreSQL with Prisma — relational data (circles, events, assignments) with strong constraints and migrations
- **Auth:** Google OAuth (passport-google-oauth20) issuing app JWTs in httpOnly cookies — the brief requires Google/Gmail login
- **Payments:** None — free for the MVP; payments (Stripe/Polar) considered only when a paid tier is designed
- **Analytics:** PostHog — free tier, funnels for "created event → matched → revealed"
- **Email:** Resend — invitations, assignment-ready and reveal-day emails
- **Error tracking:** Sentry — catch production errors, with PII scrubbing

## Tooling

- **Coding agent:** Claude Code
