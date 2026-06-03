# Handoff: Sateva — Travel eSIM / Hotspot Data App

## Overview
Sateva sells pay-as-you-go data plans for a portable Wi-Fi hotspot / eSIM. The app lets a
traveler pick a plan, create an account, grant the permissions a VPN tunnel needs, and get
online in seconds — then manage the live connection (a big power button), data/time quota,
and their account. This package documents the full visual system, every screen, and every
animation so the app can be rebuilt in a production codebase.

The product is intended to ship cross-platform (the original brief specified **Flutter**).
This README is framework-agnostic — implement in Flutter, React Native, SwiftUI + Jetpack
Compose, or web, using that environment's idioms.

## About the Design Files
The files in `design_files/` are **design references authored in HTML/CSS/React (Babel)** —
a high-fidelity interactive prototype showing the intended look and behavior. **They are not
production code to copy.** The task is to **recreate these designs in the target codebase**
using its established patterns, component library, navigation, and state management. If no
codebase exists yet, choose the most appropriate framework (Flutter, per the brief) and build
there.

`Sateva-Figma-Import.html` is a single self-contained build of the whole document (foundations,
components, all screens) — open it in a browser to see everything, or import it into Figma via
the **html.to.design** plugin for editable layers.

## Fidelity
**High-fidelity (hifi).** Final colors, typography, spacing, geometry, and motion are all
specified below and implemented in the prototype. Recreate the UI pixel-accurately using the
codebase's libraries. The device frame (iPhone Dynamic Island, status bar, home indicator) is
prototype chrome — use the platform's real chrome.

---

## Design Tokens

### Color — the ENTIRE palette (strict black & white)
The system is intentionally monochrome. **Color appears in exactly one place: the brand
flag-globe logo.** Never introduce accent/semantic colors. Success, error, active, and disabled
states are expressed through fill, weight, opacity, and iconography — never hue.

| Token | Light | Dark | Use |
|---|---|---|---|
| black | `#000000` | — | Primary text, filled buttons, active, logo wordmark (light) |
| white | `#FFFFFF` | — | Surfaces (light), text on black, wordmark (dark) |
| surface gray | `#F5F5F5` | — | Light input fills, subtle surfaces |
| border gray | `#E5E5E5` | — | Hairlines, dividers, empty input borders (light) |
| muted text | `#9E9E9E` | `#9E9E9E` | Secondary text, captions, hints, disabled |
| dark surface | — | `#1A1A1A` | Dark-mode input/card fills |

Semantic resolution per theme:
| Semantic | Light | Dark |
|---|---|---|
| `bg` | `#FFFFFF` | `#000000` |
| `fg` | `#000000` | `#FFFFFF` |
| `fill` (input/surface) | `#F5F5F5` | `#1A1A1A` |
| `hairline` | `#E5E5E5` | `rgba(255,255,255,0.14)` |
| `accent` (filled control) | `#000000` | `#FFFFFF` |
| `on-accent` (text on accent) | `#FFFFFF` | `#000000` |

> Note: dark-mode hairlines use translucent white `rgba(255,255,255,0.14)` rather than literal
> `#E5E5E5` — pure `#E5E5E5` on black reads as a bright outline. Match the intent (a subtle
> hairline), not the literal hex.

### Typography
Font family: **Inter**, weights **400 / 500 / 600 only**. Tabular numbers (`font-feature-settings: "tnum"`)
for all counts, prices, quotas, phone numbers, timers.

| Style | Size | Weight | Line-height | Letter-spacing |
|---|---|---|---|---|
| Display | 28 | 600 | 1.2 | −0.02em |
| Heading | 22 | 600 | 1.25 | −0.018em |
| Subheading | 18 | 600 | 1.3 | −0.012em |
| Body | 15 | 400 | 1.5 | 0 |
| Body emphasis | 15 | 600 | 1.5 | 0 |
| Caption | 13 | 400 | 1.4 | 0 |
| Micro | 11 | 400 | 1.3 | 0 |
| Wordmark "SATEVA" | 15 (chrome) / 22–26 (welcome) | 600 | — | 0.14–0.30em (tracked) |

Minimum tap target: **44px**. Minimum on-screen text: 11px (micro), used sparingly.

### Spacing scale (px)
`4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 56 · 80`. Default screen side padding is **24**.
List/section side padding is sometimes **16**.

### Geometry
- Card radius: **12**
- Button / input / field radius: **10**
- Pill / chip / avatar / dot: **999** (full)
- Bottom-sheet top corners: **18**
- Hairline stroke: **0.5px** (never 1px). No drop shadows anywhere except the splash globe.

### Iconography
Outlined, **stroke width 1.5**, `stroke-linecap/linejoin: round`, 24px default grid. Filled
variants are reserved for the active/connected state only. Icon set used: power, wifiOff, globe,
bolt, cloudOff, chevronRight, chevronDown, arrowLeft, check, x, home, layers, user, clock, data,
mail, shield, help, language, signOut, edit, search, eye, eyeOff. (See `design_files/sateva-icons.jsx`
for exact paths.)

---

## Brand
- **Logo:** a colorful "flag-globe" (national flags wrapped on a sphere) — the single source of
  color. Asset: `design_files/assets/sateva-globe.png` (circular, transparent corners).
- **Wordmark:** "SATEVA" set in Inter 600, tracked, rendered as **theme-aware text** (black on
  light, white on dark) — do NOT bake the wordmark into an image, so it stays crisp and inverts.
- **Lockup:** `[globe] SATEVA` used in every app bar (globe ~24px + wordmark). On the Welcome and
  Splash screens the globe is large (130–156px) with the wordmark beneath.
- Country/flag selectors render flags **desaturated (grayscale)** to stay within the B&W system.

---

## Navigation
Three primary tabs via a **bottom tab bar** (consistent across all three): **Home · Plans · Account**.
- Bottom bar: top hairline border, three equal items, each a stacked icon (22px) + micro label,
  muted when inactive, `fg` when active. ~8px top / 22px bottom padding (respect safe-area).
- Flows that are not tabs (Splash, Welcome, Onboarding, Sign-in, Auto-setup, Sign-up sheet) have
  **no** bottom bar; they use a top app bar with a back affordance where relevant.
- App launch order: **Splash → Welcome** (first run) → onboarding → Home. Returning users:
  Splash → Welcome → Sign-in → Home.

---

## Screens / Views

### 0. Splash (launch)
- **Purpose:** Branded launch moment; auto-advances to Welcome.
- **Layout:** Full-bleed `bg`. Centered hero stage: globe + wordmark + tagline. Loader dots pinned
  ~46px from bottom.
- **Components & content:**
  - Colorful globe **152px**, centered, with a faint radial halo behind it.
  - Two **3D orbital rings** around the globe (tilted ellipses), each carrying one small node dot.
  - Background (monochrome, `fg` at very low opacity): a breathing radial **glow**, three
    **expanding ripple rings**, and ~14 drifting **mote** dots.
  - Wordmark "SATEVA" (25px, 600, letter-spacing 0.30em) revealed letter-by-letter beneath globe.
  - Tagline "Fast internet, anywhere you go" (caption, muted).
  - Three **loader dots** pulsing.
- **Behavior:** Auto-advance to Welcome after **3600ms**; tap anywhere to skip. Theme-aware
  (white field in light, black in dark).

### 1. Welcome (first-run front door)
- **Purpose:** State the value; route to onboarding ("Get started") or Sign-in.
- **Layout:** Centered column, 24px side padding. Top→bottom: globe **156px**, wordmark "SATEVA"
  (26px), Display "Internet on demand", body-muted "Buy data. Tap connect.", an outline info pill,
  spacer, primary button, "Already have an account? Sign in" link.
- **Content:**
  - Headline: **Internet on demand**
  - Sub: **Buy data. Tap connect.**
  - Pill (hairline border, bolt icon): **Fast internet, anywhere you go**
  - Primary button: **Get started** → onboarding
  - Link: **Sign in** → Sign-in
- **Behavior:** Entrance stagger of elements (12px rise + fade) on first show.

### 2. Get started — guided onboarding (6 steps)
A single stepped flow with a **top stepper** (6 nodes). Each completed step's number becomes a
filled check (pop animation); the connector bar fills left→right. Top app bar: back chevron
(goes to previous step, or exits to Welcome on step 1) + "Step N of 6". Primary action button
pinned at bottom.

1. **Language** — Subheading "Choose your language" + caption "You can change this later in
   Account". A **search field** ("Search language") over a scrollable selectable list of **13
   languages** (native name in body-emphasis + English name in muted caption, with a radio that
   becomes a filled check when selected). Default: English. Footer: **Continue**.
   Languages: English, Español (Spanish), Français (French), Deutsch (German), Italiano (Italian),
   Português (Portuguese), Nederlands (Dutch), 日本語 (Japanese), 한국어 (Korean), 中文 (Chinese),
   العربية (Arabic), हिन्दी (Hindi), Русский (Russian).
2. **Plan** — "Choose a plan" + "Pay only for what you need". A **search field** ("Search data or
   duration") + **filter chips** (All / Hourly / Daily +; active chip filled). Scrollable list of
   selectable plan rows. Footer **Continue** disabled until a plan is selected.
   - Plans (cheapest first): **3 GB · 12 hours · $2.50** · **5 GB · 24 hours · $4.00** ·
     **20 GB · 7 days · $12.00** · **50 GB · 30 days · $28.00**. (Search matches data/time/price;
     Hourly = times containing "hour", Daily+ = times containing "day".)
3. **Your details** — "Your details" + "Create your account to continue". Three fields:
   - **Phone number**: a country-code picker (grayscale flag + dial code + chevron-down) joined to
     a tel input (placeholder "555 0142"). Tapping the picker opens the **Country sheet** (bottom
     sheet, searchable list of 16 countries with grayscale flags + names + dial codes; current is
     checked).
   - **Email**: email input, placeholder "you@email.com".
   - **Password**: masked input (placeholder "At least 6 characters") with a show/hide **eye**
     toggle; hint "Use at least 6 characters."
   - Footer **Continue** disabled until: phone digits ≥ 6 **and** valid email
     (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`) **and** password length ≥ 6.
4. **Allow location** — Centered permission body: 96px circular icon (globe), title, description
   "Sateva uses your location to connect you to the fastest nearby gateway." Footer button:
   **Allow location** → "Requesting…" (disabled ~1000ms) → granted (icon circle fills, check pops)
   → auto-advances after ~850ms.
5. **Allow VPN** — Same pattern, shield icon, "A VPN configuration is required to route your device
   through the secure tunnel." Footer **Allow VPN** → requesting → granted → auto-advance.
6. **Review** — "Review" + "Confirm and start your connection". A review card with rows: **Plan**
   (data·duration / price), **Account** (dial+phone / email), **Location** (Allowed ✓), **VPN**
   (Allowed ✓). Caption: "Tapping Start creates your account, signs you in and activates the plan."
   Footer: **Start**.
   - **Start → Registering sequence:** centered ring + four step rows that complete in order —
     **Creating account · Signing in · Activating plan · Connecting** (~820ms each) — then lands on
     **Home (Connected)**.

### 3. Sign-in (returning user)
- **Purpose:** Authenticate with phone + password.
- **Layout:** Top app bar with back chevron → Welcome. "Welcome back" heading + "Enter your phone
  and password" caption. **Phone number** field (same country-code picker as onboarding) +
  **Password** field (masked, eye toggle). Primary **Sign in** → Home. Bottom link: "New here?
  Browse plans" → Plans.
- **Error state:** password field gets a black border + 6px **shake** ×3 + message "Incorrect
  password. Try again." (no red).

### 4. Plans (tab)
- **Purpose:** The catalog; reachable without an account (price discovery with zero friction).
- **Layout:** Top app bar (wordmark lockup). Heading "Plans" + "Pay only for what you need".
  Scrollable list of **PlanCard**s (data·duration over price, chevron). Bottom tab bar (Plans active).
- **States:** `list` (cards, staggered entrance), `loading` (4 skeleton shimmer blocks),
  `empty`/error (cloudOff icon, "Couldn't load plans", "Pull down to retry").
- **Behavior:** Tapping a plan while logged-out raises the **Sign-up sheet**; tap = scale 0.98 + haptic.

### 5. Sign-up sheet (bottom sheet over Plans)
- **Purpose:** Quick capture when a logged-out user taps a plan.
- **Content:** Drag handle, "Sign up to buy", plan summary (data·time·price), **Phone number**
  (country-code picker) + **Password** (masked, eye), a terms checkbox ("I agree to the terms"),
  primary **Continue to PayPal** (disabled until terms checked).

### 6. Auto-setup — repeat purchase
- **Purpose:** Provisioning progress when an already-onboarded user buys another plan (post-PayPal).
- **Layout:** Centered progress ring with **N/total** count + current-step subheading, and a list of
  5 step rows: **Payment confirmed · Voucher created · Configuring tunnel · Activating plan ·
  Connecting**. Ring fills clockwise per step; current row shows a rotating arc; done rows show a
  check. On failure: "Couldn't connect", failed row shows ✕, a **Retry** button appears.

### 7. Home — Connected (tab)
- **Purpose:** Home base when the tunnel is live.
- **Layout:** App bar: wordmark lockup + **StatusPill "Connected"** (filled dot). Centered **PowerButton**
  (120px, filled, 3 phased ripple rings) + caption "Tap to disconnect". Two **StatCards**:
  "Data left — 3.2 GB / 5 GB" with a **QuotaBar** (64%), and "Time left — 21h 34m". Bottom tab bar
  (Home active).
- **Behavior:** Tapping the power button → Paused. Quota bar animates fill on entry.

### 8. Home — Paused (tab)
- Power button is **outlined** (no rings), caption "Tunnel is off"/"Tap to connect". A **Reconnect**
  button appears under the stat cards. Tapping power or Reconnect → Connecting (rotating ring,
  ~1100ms) → Connected.

### 9. Home — No plan (tab)
- App bar shows "No active plan" (muted) instead of the pill. Centered empty state: wifiOff icon
  (slow opacity pulse), "You're not connected", "Pick a plan to get online", **Browse plans** button.

### 10. Home — Expired (tab)
- App bar pill "Expired" (no dot, faded). A faded, strikethrough **PlanCard** of the lapsed plan
  ("5 GB · 24 hours · Expired May 28") above **Renew this plan** (primary) + **Choose new plan** (ghost).

### 11. Account (tab)
- **Layout:** App bar (wordmark lockup). Heading "Account". Profile block: 64px **Avatar** (filled,
  white initials "MA") + name "Maya Adler" + muted phone. Scrollable rows grouped under
  **PROFILE** (Name, Email, Language — each a 56px row with value + chevron) and **SUPPORT** (Help,
  Terms & privacy). **Sign out** ghost button (destructive via copy, never red). Version "Sateva 1.0.0".
  Bottom tab bar (Account active).

---

## Components (spec)
All components invert cleanly light↔dark (filled black-on-white becomes filled white-on-black).

- **Button** — heights lg 48 / md 40 / sm 32; radius 10; text 15/500. Variants: **primary**
  (filled `accent`/`on-accent`), **ghost** (0.5px `fg` border, transparent). Full-width by default.
  Disabled = `fill` bg + muted text. Press: scale 0.97; release springs back.
- **TextField** — 48 tall, radius 10, 0.5px hairline. Empty = gray border; **focus = `fg` border**
  (150ms); error = `fg` border + caption message below (never red). Holds plain text, email.
- **PhoneField** — a `phone-row` (48 tall, hairline, radius 10) = country picker button
  (grayscale flag + dial code + chevron, right hairline divider) + tel input. Opens Country sheet.
- **PasswordField** — TextField with masked value, a 36px ghost **eye/eyeOff** toggle button on the
  right, min 6 chars. (Replaces the older PIN concept — there is **no** numeric PIN anywhere.)
- **SearchField** — 44 tall, `fill` background, leading magnifier, trailing clear (✕) when non-empty.
- **Filter chips** — pill, 30 tall, hairline; active chip fills `accent`/`on-accent`.
- **Stepper** — row of numbered nodes (26px circles); pending = muted hairline, current = `fg`
  outline, done = filled `accent` with check (300ms pop). Connector bars fill left→right (scaleX).
- **PlanCard** — hairline card, radius 12, 16 padding; data·duration (15/600) over price (muted),
  trailing chevron. Expired variant: 50% opacity + strikethrough. **PlanPick** = selectable variant
  with a trailing radio that becomes a filled check.
- **StatusPill** — pill, 0.5px border, 11/500, 6px dot. Connected (filled dot) · Paused/Saved
  (hollow dot) · Connecting · Expired (no dot, muted/faded).
- **PowerButton** — 120px circle (96 small). Connected = filled + 3 ripple rings; Paused = outlined;
  Connecting = rotating ring. Hit target +24px beyond the visual.
- **QuotaBar** — 4px track (hairline), filled `fg`, both ends radius 999.
- **StatCard** — hairline card, radius 12, 16 padding: muted caption label over body-emphasis value;
  optional QuotaBar.
- **BottomSheet** — top drag handle, 18px top corners, 24 padding, 35%-black scrim. Hosts the
  Sign-up, Country, and plan-detail sheets.
- **Skeleton** — shimmer block, gradient sweep, 1.2s linear loop.
- **Avatar** — 64px filled circle, white initials 22/600.
- **Country sheet** — bottom sheet: title, search field, scrollable list of countries (grayscale
  flag + name + dial code; current is checked).

---

## Interactions & Animation (durations + easings)
Easing legend: `easeOutCubic = cubic-bezier(.22,.61,.36,1)`, `springOut = cubic-bezier(.34,1.56,.64,1)`,
`smooth = cubic-bezier(.2,.8,.2,1)`.

| Interaction | Duration | Easing / detail |
|---|---|---|
| Button press / release | 140ms / ~200ms | scale 0.97 down; spring back |
| Card / plan tap | 140ms | scale 0.98 |
| Field focus | 150ms | hairline → `fg` border |
| Screen entrance stagger | 280ms, ~60ms stagger | 12px rise + fade (`easeOutCubic`) |
| Bottom sheet open | 260ms | spring up + scrim fade |
| Status pill change | 200ms | cross-fade |
| Power connect | 320ms | scale 0.95→1.0 + fill cross-fade |
| Power ripple rings | 2400ms loop, 3 rings phased 800ms | scale 1→1.4, opacity 0.3→0 |
| Connecting spinner | 900ms | linear rotation |
| Quota bar fill | 700ms | `easeOutCubic` (first render); 300ms on live update |
| Skeleton shimmer | 1200ms loop | linear sweep |
| Stepper node complete | 300ms | `springOut` pop; bar fills scaleX 320ms |
| Permission request → grant | ~1000ms "requesting" then grant | grant check pop 360ms `springOut`; auto-advance ~850ms after grant |
| Registering steps | ~820ms per step (×4) | then 700ms → Home |
| Sign-in error | 300ms | 6px horizontal shake ×3 |
| **Splash** globe entrance | 1100ms | `globeIn`: scale 0.55→1 + rotateY −42°→0 (`smooth`) |
| **Splash** globe float | 6s loop | translateY ±9px + rotateY ±12° (3D, needs perspective) |
| **Splash** orbital rings | 11s & 14s loop | linear rotateZ (rings tilted via rotateX) |
| **Splash** ripples / glow / motes | 4s / 4.5s / ~4s loops | monochrome ambient |
| **Splash** wordmark reveal | 600ms per letter, 75ms stagger, starts ~1000ms | rise + fade |
| **Splash** auto-advance | 3600ms | → Welcome (tap to skip) |

**Haptics** (map to platform): light = taps/presses/step completions; medium = flow completion;
heavy = errors.

**Reduce-motion:** when the OS "reduce motion" setting is on, disable all decorative/looping
animations (ripples, float, ripples, shimmer, motes) and shorten functional transitions to ~100ms.
Content must render in its final state (never stuck at opacity 0).

---

## State Management
- **Auth/session:** `isOnboarded`, `isSignedIn`, `account { country, phone, email }` (password not
  persisted client-side beyond auth).
- **Onboarding flow:** `stepIndex (0–5)`, `completedSteps[]`, `language`, `selectedPlan`,
  `planQuery`, `planCategory`, `country`, `phone`, `email`, `password`, `locationStatus
  (idle|requesting|granted)`, `vpnStatus (idle|requesting|granted)`, `phase (steps|registering)`.
  Validation gates the Continue button per step (see step 3 rules).
- **Connection:** `connectionState (connected|paused|connecting|noplan|expired)` drives Home.
  Tapping power toggles connected↔paused; reconnect goes connecting→connected (~1100ms).
- **Plans:** `planLoadState (list|loading|empty)`; `quota { dataUsed, dataTotal, timeLeft }`.
- **Theme:** light/dark from OS; all colors resolve via the semantic tokens above.
- **Navigation:** bottom-tab index for Home/Plans/Account; stack for the non-tab flows.

## Design Tokens — quick reference
(See `design_files/sateva-tokens.css` for the canonical source.)
- Colors: `#000 #FFF #F5F5F5 #E5E5E5 #9E9E9E #1A1A1A`; dark hairline `rgba(255,255,255,0.14)`.
- Radii: card 12 · button/input 10 · sheet-top 18 · pill 999. Hairline 0.5px.
- Spacing: 4 8 12 16 20 24 32 40 56 80. Type scale: 28/22/18/15/13/11. Font: Inter 400/500/600.

## Assets
- `design_files/assets/sateva-globe.png` — the colorful flag-globe brand mark (transparent corners,
  circular). The only colored element in the app. Provide @2x/@3x or an SVG in production.
- All other iconography is line icons (stroke 1.5) — see `sateva-icons.jsx` for the exact SVG paths;
  substitute your platform's icon set (e.g. Lucide / SF Symbols / Material) matched to these.
- Font: **Inter** (Google Fonts) weights 400/500/600.

## Files (in design_files/)
- `Sateva-Figma-Import.html` — single self-contained build of the entire design doc (open in a
  browser; or import into Figma via html.to.design).
- `Sateva Design System.html` — the multi-file source entry (loads the JSX/CSS below).
- `sateva-tokens.css` — canonical design tokens (colors, type, spacing, geometry).
- `sateva.css` — all component + screen + animation CSS (keyframes, durations, easings here).
- `sateva-icons.jsx` — the icon set (exact SVG paths, stroke 1.5).
- `sateva-primitives.jsx` — phone frame, status bar, wordmark/logo lockup, Button, StatusPill,
  QuotaBar, PlanCard, PowerButton, StatCard, Avatar, HeroSphere (legacy).
- `sateva-screens.jsx` — Welcome, Sign-in, Plans, Sign-up sheet, Auto-setup, Home (all states),
  Account, BottomTabs.
- `sateva-onboarding.jsx` — the 6-step guided flow, Country sheet, languages, registering sequence.
- `sateva-splash.jsx` — the animated splash screen.
- `sateva-foundations.jsx` / `sateva-components.jsx` — the documentation sections (color/type/
  spacing/geometry/motion + component specimens) — useful as a living spec reference.
- `sateva-app.jsx` — assembles the doc + the interactive Live preview + Tweaks (theme / connection
  state / safe-area density / reduce-motion).
