---
name: "OmniMeet Studio — Obsidian & Signal Cobalt"
description: "Broadcast-grade dark obsidian UI system with electric cobalt actions, emerald WebRTC telemetry, and crisp tonal layering for OmniMeet."
---

## Overview

OmniMeet Studio is a broadcast-grade, low-glare dark interface engineered for real-time WebRTC video conferencing and AI meeting intelligence. Designed for enterprise hosts, distributed engineering teams, and zero-friction guest participants, it pairs deep obsidian surfaces with electric cobalt primary actions and emerald live-telemetry signals.

The visual language follows a **Tonal Precision** approach: zero decorative clutter during live calls, strict 1px ghost borders, tabular numerals for all clocks and latency readouts, and clear semantic separation between live hardware states (active, muted, screen-sharing, and destructive call termination).

## Colors

The palette anchors on deep obsidian neutrals (`#101319` base surface, `#0B0E14` recessed stage) so video feeds and shared screens remain the brightest focal point without halation. Electric cobalt (`#2563EB` container, `#B4C5FF` high-contrast tint) drives primary actions, while emerald (`#4EDEA3`) signals active WebRTC mesh health and live audio. Destructive controls and muted states use calibrated crimson tokens (`#93000A` / `#FFB4AB`).

```yaml
colors:
  primary: "#B4C5FF"
  on-primary: "#002A78"
  primary-container: "#2563EB"
  on-primary-container: "#EEEFFF"
  secondary: "#4EDEA3"
  on-secondary: "#003824"
  secondary-container: "#006C49"
  on-secondary-container: "#BEFFDB"
  tertiary: "#FFB596"
  on-tertiary: "#581E00"
  tertiary-container: "#BC4800"
  on-tertiary-container: "#FFEDE6"
  error: "#FFB4AB"
  on-error: "#690005"
  error-container: "#93000A"
  on-error-container: "#FFDAD6"
  background: "#101319"
  on-background: "#E1E2EB"
  surface: "#101319"
  surface-dim: "#0B0E14"
  surface-bright: "#363940"
  surface-container-lowest: "#0B0E14"
  surface-container-low: "#191C22"
  surface-container: "#1D2026"
  surface-container-high: "#272A31"
  surface-container-highest: "#32353C"
  on-surface: "#E1E2EB"
  on-surface-variant: "#C3C6D7"
  outline: "#8D90A0"
  outline-variant: "#2C303D"
  whiteboard-surface: "#F8FAFC"
  on-whiteboard-surface: "#0F172A"
```

## Typography

**Outfit** provides geometric authority for display headlines and screen titles, **Geist** delivers crisp legibility for dense controls, chat feeds, and AI transcripts, and **Geist Mono** renders room codes, live clocks (`HH:MM:SS`), and latency telemetry with `tabular-nums`. Every display and headline level above `32px` includes a `-mobile` counterpart.

```yaml
typography:
  display-lg:
    fontFamily: "Outfit"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 54px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Outfit"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.3px
  headline-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Outfit"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.15px
  headline-sm:
    fontFamily: "Outfit"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Geist"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Geist"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Geist"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Geist Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Geist Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

OmniMeet uses a **Fluid Full-Bleed Stage** for active calls and whiteboards, and a **12-Column Centered Grid** (`max-w-7xl`, `24px` desktop margins, `16px` mobile margins) for the landing page, hub, and archives. Spacing follows a strict `4px` / `8px` base scale. On mobile (`<768px`), multi-column grids collapse to single columns, secondary sidebars become full-height drawers/sheets, and the in-call dock condenses auxiliary toggles into the `More` menu.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is achieved through **tonal surface stepping** (`surface-container-lowest` `#0B0E14` -> `surface` `#101319` -> `surface-container-low` `#191C22` -> `surface-container` `#1D2026` -> `surface-container-high` `#272A31`) paired with crisp `1px` ghost borders (`outline-variant` `#2C303D`). Floating overlays (modals, popovers, in-call control docks, and live caption strips) use `surface-container-high` with subtle ambient shadow (`0 16px 40px rgba(0, 0, 0, 0.45)`). Avoid heavy drop shadows on static cards.

## Shapes

Precision Studio geometry balances approachable interactivity with technical rigor: `8px` (`DEFAULT`) for buttons, inputs, and icon toggles; `12px` (`md`) for cards and video tiles; `16px` (`lg`) for modals and sidebars; and `9999px` (`full`) for status pills, avatars, and floating call control docks.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate and deterministic. Micro-state changes (mute toggles, hover highlights, tab switches) resolve in `120ms`, while drawers, modals, and side panels enter smoothly in `220ms` with deceleration easing. Nothing loops purely for decoration; telemetry dots pulse only when a WebRTC stream or AI transcription engine is actively live.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is direct, technical, and reassuring—written in **sentence case** for headings and descriptions, and **title case** for primary buttons and navigation labels. Action labels use clear verbs (*"Join Meeting Now"*, *"Copy Invite Link"*, *"Generate Summary"*, *"End Call for All"*). Empty states explain what will appear and offer one clear next step. All clocks use `HH:MM:SS`, dates use `DD/MM/YYYY`, and latency uses `<15ms`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
