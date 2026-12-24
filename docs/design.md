---
version: alpha
name: SantaCircle
description: A cute, modern Christmas-village design system — chunky sticker-style cards, rounded type and warm festive colour that stays calm enough for daily team use.
colors:
  primary: "#B82032"
  primary-hover: "#9C1A2A"
  on-primary: "#FFFFFF"
  secondary: "#145C42"
  secondary-hover: "#0F4A35"
  on-secondary: "#FFFFFF"
  accent: "#F5D98B"
  accent-strong: "#E9BE55"
  on-accent: "#182B40"
  surface: "#F7F3E9"
  surface-raised: "#FFFFFF"
  surface-blush: "#FBE4E4"
  surface-mint: "#DFF1E8"
  surface-ice: "#E5F0F9"
  night: "#182B40"
  night-raised: "#223A55"
  on-night: "#F7F3E9"
  text: "#182B40"
  text-muted: "#566678"
  border: "#E4DAC3"
  focus-ring: "#2F6FA8"
  success: "#1F8A5B"
  warning: "#8A5A00"
  error: "#B3261E"
  info: "#2F6FA8"
typography:
  display:
    fontFamily: "Fredoka, 'Baloo 2', system-ui, sans-serif"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: -0.01em
  h1:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.15
  h2:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.2
  h3:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.6
  body-small:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.5
  caption:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: 0.08em
  handwriting:
    fontFamily: "Caveat, cursive"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.3
rounded:
  sm: 10px
  md: 16px
  lg: 24px
  xl: 32px
  full: 999px
spacing:
  "1": 4px
  "2": 8px
  "3": 12px
  "4": 16px
  "5": 24px
  "6": 32px
  "7": 48px
  "8": 64px
  "9": 96px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.h3}"
    rounded: "{rounded.full}"
    padding: 14px 28px
    height: 52px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
    typography: "{typography.h3}"
    rounded: "{rounded.full}"
    padding: 14px 28px
    height: 52px
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    typography: "{typography.h3}"
    rounded: "{rounded.full}"
    padding: 14px 28px
    height: 52px
  button-gold:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.h3}"
    rounded: "{rounded.full}"
    padding: 14px 28px
    height: 52px
  button-ghost:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    typography: "{typography.h3}"
    rounded: "{rounded.full}"
    padding: 12px 24px
    height: 48px
  button-disabled:
    backgroundColor: "{colors.border}"
    textColor: "{colors.text-muted}"
    typography: "{typography.h3}"
    rounded: "{rounded.full}"
    padding: 14px 28px
    height: 52px
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: 14px 16px
    height: 52px
  card:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: 24px
  card-night:
    backgroundColor: "{colors.night}"
    textColor: "{colors.on-night}"
    typography: "{typography.body}"
    rounded: "{rounded.xl}"
    padding: 32px
  chip:
    backgroundColor: "{colors.surface-mint}"
    textColor: "{colors.secondary}"
    typography: "{typography.body-small}"
    rounded: "{rounded.full}"
    padding: 6px 14px
  gift-tag:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.handwriting}"
    rounded: "{rounded.md}"
    padding: 12px 20px
  countdown-tile:
    backgroundColor: "{colors.night-raised}"
    textColor: "{colors.on-night}"
    typography: "{typography.h1}"
    rounded: "{rounded.md}"
    padding: 16px
    width: 88px
  avatar:
    backgroundColor: "{colors.surface-blush}"
    textColor: "{colors.primary}"
    typography: "{typography.h3}"
    rounded: "{rounded.full}"
    size: 44px
  toast:
    backgroundColor: "{colors.night}"
    textColor: "{colors.on-night}"
    typography: "{typography.body-small}"
    rounded: "{rounded.md}"
    padding: 14px 18px
---

# SantaCircle Design System

## Overview

SantaCircle is the place where teams, friends and families run a Secret Santa and keep the memories afterwards. The look is a **cosy toy-shop Christmas village**: chunky, rounded, sticker-like shapes, warm cream paper, deep midnight-blue night skies and small bursts of gold. It should feel like unwrapping something — playful and a little bit magical — while still being a calm, readable tool that an HR manager can use at 4 pm on a Tuesday.

Emotional tone: **cute, cosy, celebratory.** The people looking at it are colleagues and friends on phones and laptops, casually, a few times a month in December and once a year to revisit memories.

Anti-patterns: (1) never a corporate-grey dashboard with a Santa hat sticker on it; (2) never decoration that sits on top of buttons, tables or forms; (3) never a wall of motion — snow falls constantly but everything else moves only on purpose.

## Colors

The user-supplied Christmas palette is kept intact and given roles. **Christmas red (`primary`)** is reserved for the one action that matters on a screen. **Pine green (`secondary`)** carries navigation, selected states and "joined/confirmed" feedback. **Golden glow (`accent`)** is the sparkle: highlights, gift tags, countdown emphasis, confetti. **Snow cream (`surface`)** is the page background — warmer and softer than white — and white (`surface-raised`) is for cards that sit on it. **Midnight (`night`)** is used for hero skies, the reveal stage and the Dec 25 reveal, where lights and gold glow best.

Soft tints (`surface-blush`, `surface-mint`, `surface-ice`) give cards and chips colour without adding more saturated hues. Body text is `text` on cream/white (≥ 12:1). `text-muted` is for secondary copy only and stays ≥ 4.5:1 on cream. Gold is never used for text on cream; on gold, always use `on-accent`. Semantic colours (`success`, `warning`, `error`, `info`) are used for status only, always paired with an icon or word, never colour alone.

## Typography

**Fredoka** (rounded, friendly, still crisp) for display and headings; **Nunito** for body and UI text, as it's soft but very legible at 14–16px; **Caveat** handwriting is used *only* for the "Dear Santa" wishlist letter, gift tags and the reveal name — it signals "a human wrote this". Display (56px) is for the landing hero and reveal; h1–h3 for page and card titles; `body` is the default; `caption` is uppercase eyebrow text. On mobile, display drops to 38px and h1 to 30px. Never set long paragraphs in Caveat.

## Layout

An 8px-based spacing scale (4 → 96). Content max-width 1120px; app pages use a 12-column grid on desktop, 4 on mobile. Density is **generous**: cards breathe (24px padding), sections are separated by 48–96px. Navigation is a floating pill bar on top (desktop) and a bottom tab bar (mobile) with five items: Home, Circles, Santa, Memories, Me. Decorative scenery (hills, trees, lights) lives only in page headers and empty areas, never inside forms or tables.

## Elevation & Depth

Two strategies, used together. **Sticker depth**: a 2px `border` plus a hard-ish offset shadow (`0 4px 0 border-colour`) on buttons and key cards, making them feel like chunky stickers that press down on click (translateY 2px, shadow shrinks). **Pillow depth**: soft diffuse shadows (`0 12px 32px rgba(24,43,64,.10)`) for floating surfaces such as modals, the nav pill and toasts. On night surfaces, depth comes from lighter raised surfaces (`night-raised`) and warm glows rather than shadows.

## Shapes

Everything is round. Buttons, chips and avatars are fully rounded (pill). Inputs are `md` (16px), cards `lg` (24px), hero panels and the reveal stage `xl` (32px). Round shapes signal friendliness and safety; the only sharp edges allowed are the folded corner of a gift tag and the zig-zag of a ribbon. Don't mix radii inside one component.

## Components

- **Buttons** — `button-primary` (red) for the main action ("Create your Secret Santa", "Unwrap your gift"); `button-secondary` (green) for confirm/join; `button-gold` for celebratory moments; `button-ghost` for everything else. One primary per view. Pressed state moves down 2px; focus shows a 3px `focus-ring` outline with 2px offset. Disabled uses `button-disabled` with a tooltip explaining why.
- **Inputs** — `input` has a 2px `border`, turns `secondary` on focus and `error` with helper text below on error. Labels are always visible above the field.
- **Cards** — `card` on cream with sticker or pillow depth. `card-night` for hero/reveal stages. Cards used as links lift 4px on hover.
- **Chips** — `chip` shows status (Joined, Waiting, Revealed) with an icon.
- **Gift tag** — `gift-tag` (handwriting on gold, angled −2°) displays a name or message: the recipient's name on reveal, a wishlist item, a "From:" label on Dec 25.
- **Countdown tile** — `countdown-tile` shows days / hours / mins / secs until 25 Dec.
- **Avatar** — initials on blush, or a photo; ringed in gold for the "Santa reveal" moments.
- **Toast** — `toast` appears bottom-centre for 4s with a Santa-voice message ("Ho ho ho! Saved.").
- **Mascots** — Santa (hero, reveal, Dec 25), Snowman (empty/loading/errors), Elf (join/confirmation). Always the same flat-vector cute style; three-quarters of screens have no mascot.

## Do's and Don'ts

**Do**
- Use red for one primary action per screen and green for confirmation/navigation.
- Keep snow behind content (z-index below, pointer-events none) and pause it for `prefers-reduced-motion`.
- Give every animated moment (unwrap, reveal, collage) a static fallback and a "skip" control.
- Keep Christmas copy warm and short — "Ho ho ho! You've got a match."
- Pair status colours with icons and words; keep touch targets ≥ 44px.
- Use the handwriting font only for names, tags and the wishlist letter.

**Don't**
- Don't put Santa, reindeer and elves on every screen; they are rare treats.
- Don't place decoration (lights, ribbon, snow) over forms, tables or buttons.
- Don't show who someone's Secret Santa is anywhere — in UI, URLs, emails or API responses — before the Dec 25 reveal moment.
- Don't mix illustration styles (flat vector with photoreal 3D) or add gradients to mascots.
- Don't use more than two festive accents in one component.
- Don't rely on motion to convey meaning, and don't autoplay sound.
