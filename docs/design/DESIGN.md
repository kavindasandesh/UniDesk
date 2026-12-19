# UniDesk Design System (`v1` — Dark Baseline)

This document defines the tokens, typography, brand lockups, UI primitives, university ID rules, UX pattern decisions, and accessibility contrast ratios for UniDesk (`feat/web-ux-and-uni-id`).

---

## 1. Design Decisions (One-Line Reasoning)

- **Dark-only baseline (`#0F1014` canvas, `#171920` cards, `#1E2129` controls):** Reduces eye strain during late-night student study sessions and makes the `#B8F01E` lime primary action unmistakable without visual noise.
- **Strict `#B8F01E` lime discipline:** Restricting lime strictly to primary actions, `:focus-visible` rings, active sidebar indicators, and progress bars preserves instant visual hierarchy across dense student tools.
- **Dark `#0F1014` (`--on-accent`) text on lime fills:** Yields a `14.05:1` AAA contrast ratio on `#B8F01E`, whereas light `#F2F2F0` on lime would fail WCAG contrast (`1.21:1`).
- **Dedicated `--danger` (`#D92D20`) vs `--danger-text` (`#FF8A80`):** `#D92D20` provides crisp `3.63:1–3.93:1` non-text borders, while `#FF8A80` boosts small error message legibility to `7.69:1–8.33:1` on dark backgrounds.
- **Icon + border + text for every error:** Ensures colour-blind students and screen-reader users perceive validation errors without relying on hue alone (WCAG 1.4.1).
- **Dual-logo SVG lockup (`public/brand/logo.svg` + `public/brand/name logo.svg`):** Pairs the `1:1` icon mark with the tightly cropped wordmark so expanded headers show full brand identity while `<640px` navbars and collapsed sidebars scale cleanly to the icon mark.
- **Self-hosted `next/font/local` (`Nunito`, `Inter`, `JetBrains Mono`):** Eliminates runtime Google CDN requests for privacy, cPanel reliability, and zero Cumulative Layout Shift (CLS).
- **16px minimum body and input text (`--font-ui`):** Keeps form fields comfortable to read on desktop and prevents automatic viewport zoom on mobile browsers at `375px`.
- **Monospace (`JetBrains Mono`) for university IDs, counts, and dates:** Makes structured registration numbers (`EN121385`) easy to scan character-by-character so students catch typos immediately.
- **8px spacing grid & `44×44px` minimum interactive targets:** Prevents accidental taps on mobile screens (`375×812`) and satisfies WCAG 2.2 Target Size requirements.
- **Full-screen sliding curved acrylic layout (`src/app/(auth)/layout.tsx` & `.acrylic-panel` / `.acrylic-card`):** Expands `/login` and `/signup` edge-to-edge across the viewport (`100vw × 100vh`) with dark frosted acrylic (`backdrop-filter: blur(8–24px) saturate(140–150%)`, micro-grain noise, specular 1px inner border, and CSS radial lime/slate atmospheric glow feathering seamlessly into the `#0F1014` architectural grid) and a `250ms` horizontal curved-panel slide swap while preserving WCAG AA/AAA contrast. See [UX-PATTERNS.md](./UX-PATTERNS.md).
- **Flexible, case-insensitive university ID rule (`src/lib/university-id.ts`):** Accepts any `3–20` character alphanumeric student ID after `normalizeUniversityId()` (trim, remove spaces/hyphens, uppercase), replacing the earlier fixed-format regex so students from any Sri Lankan university or institute can sign up and log in as printed on their card.
- **Focus-on-first-invalid-field & `role="alert"` feedback:** Failed submits move keyboard focus to the first invalid field (both client validation and server/mock field errors such as a taken ID) and announce errors via `role="alert"` / `aria-describedby`.
- **`150ms–250ms` transitions with `prefers-reduced-motion: reduce` override:** Keeps hover, panel entrance, and collapse feedback snappy while disabling movement for motion-sensitive users.

---

## 2. Token Reference (`src/app/globals.css`)

| Token | Value | Role |
|---|---|---|
| `--bg` | `#0F1014` | Root page background |
| `--surface` | `#171920` | Cards, sidebar, split brand panel |
| `--surface-2` | `#1E2129` | Inputs, secondary buttons, active nav background |
| `--border` | `#22252F` | Card, input, badge, and section borders |
| `--text` | `#F2F2F0` | Primary body copy, headings, labels |
| `--text-muted` | `#9CA3AF` | Helper text, secondary descriptions, inactive nav items |
| `--accent` | `#B8F01E` | Primary buttons, active nav bar, progress fills |
| `--on-accent` | `#0F1014` | Text and icons rendered inside `--accent` buttons |
| `--danger` | `#D92D20` | Error borders on inputs and alert banners |
| `--danger-text` | `#FF8A80` | Inline field error text and `FormError` alert text |
| `--warning` | `#FFB84D` | Upcoming deadline warning indicator |
| `--focus` | `#B8F01E` | `2px` solid `:focus-visible` keyboard outline |

- **Spacing scale:** `4, 8, 12, 16, 24, 32, 48, 64px`
- **Border radii:** `8px` (`--radius-control`), `12px` (`--radius-card`), `999px` (`--radius-pill`)
- **Type scale:** `12, 14, 16, 18, 24, 32, 40px` (`68ch` max body measure via `.prose-measure`)
- **Fonts:** `--font-brand` (`Nunito` 700, 800), `--font-ui` (`Inter` 400, 500, 600, 700), `--font-mono` (`JetBrains Mono` 400, 500)

---

## 3. Contrast Ratios (WCAG 2.2 Verification)

All ratios below are computed from exact sRGB relative luminance values:

| Foreground | Background | Pair Usage | Contrast Ratio | WCAG Rating |
|---|---|---|---|---|
| `--text` (`#F2F2F0`) | `--bg` (`#0F1014`) | Page headings, primary copy, links | **16.96 : 1** | AAA (Normal & Large) |
| `--text` (`#F2F2F0`) | `--surface` (`#171920`) | Card headings, field labels, sidebar active text | **15.66 : 1** | AAA (Normal & Large) |
| `--text` (`#F2F2F0`) | `--surface-2` (`#1E2129`) | Input values, secondary buttons, badges | **14.36 : 1** | AAA (Normal & Large) |
| `--text-muted` (`#9CA3AF`) | `--bg` (`#0F1014`) | Page subtitles and secondary metadata | **7.49 : 1** | AAA (Normal & Large) |
| `--text-muted` (`#9CA3AF`) | `--surface` (`#171920`) | Field helper text, inactive sidebar items | **6.92 : 1** | AA (Normal), AAA (Large) |
| `--text-muted` (`#9CA3AF`) | `--surface-2` (`#1E2129`) | Input placeholders, secondary card notes | **6.34 : 1** | AA (Normal), AAA (Large) |
| `--on-accent` (`#0F1014`) | `--accent` (`#B8F01E`) | Primary button text and loading spinner | **14.05 : 1** | AAA (Normal & Large) |
| `--danger-text` (`#FF8A80`) | `--bg` (`#0F1014`) | Error text on root background | **8.33 : 1** | AAA (Normal & Large) |
| `--danger-text` (`#FF8A80`) | `--surface` (`#171920`) | Inline field error text & icons inside cards | **7.69 : 1** | AAA (Normal & Large) |
| `--danger-text` (`#FF8A80`) | `#1F1416` (alert fill) | `FormError` (`role="alert"`) text & icon | **7.86 : 1** | AAA (Normal & Large) |
| `--warning` (`#FFB84D`) | `--bg` (`#0F1014`) | Warning text / deadline callouts | **11.06 : 1** | AAA (Normal & Large) |
| `--warning` (`#FFB84D`) | `--surface` (`#171920`) | Warning indicators inside cards | **10.21 : 1** | AAA (Normal & Large) |
| `--focus` (`#B8F01E`) | `--bg` (`#0F1014`) | Keyboard focus outline (`2px`) | **14.05 : 1** | Passes 1.4.11 (3:1+) |
| `--focus` (`#B8F01E`) | `--surface` (`#171920`) | Keyboard focus outline inside cards/sidebar | **12.98 : 1** | Passes 1.4.11 (3:1+) |
| `--danger` (`#D92D20`) | `--bg` (`#0F1014`) | Invalid control border on canvas | **3.93 : 1** | Passes 1.4.11 (3:1+) |
| `--danger` (`#D92D20`) | `--surface` (`#171920`) | Invalid control border inside cards | **3.63 : 1** | Passes 1.4.11 (3:1+) |
| `--text` (`#F2F2F0`) | `.acrylic-card` (`rgba(23,25,32,0.76)` on `#0F1014`) | Headings and labels on frosted auth form card | **16.00 : 1** | AAA (Normal & Large) |
| `--text-muted` (`#9CA3AF`) | `.acrylic-card` (`rgba(23,25,32,0.76)` on `#0F1014`) | Subtitles and helper copy on frosted auth form card | **7.08 : 1** | AAA (Normal & Large) |
| `--text` (`#F2F2F0`) | `.acrylic-panel` (`rgba(15,16,20,0.42)` + `0.80` text scrim) | Welcome title and CTA text on sliding curved acrylic panel (`>= 11.5:1` over brightest highlight, `16.96:1` over `#0F1014`) | **11.50–16.96 : 1** | AAA (Normal & Large) |
| `--text-muted` (`#9CA3AF`) | `.acrylic-panel` (`rgba(15,16,20,0.42)` + `0.80` text scrim) | Secondary copy on sliding curved acrylic panel (`>= 5.1:1` over brightest highlight, `7.49:1` over `#0F1014`) | **5.10–7.49 : 1** | AA / AAA |

---

## 4. Component Inventory (`src/components/ui/`)

| Component | Purpose & Accessibility Contract |
|---|---|
| `Logo` | Renders unaltered `/brand/logo.svg` (`1:1` icon mark) and viewBox-trimmed `/brand/name logo.svg` (`unidesk.` wordmark) in `lockup`, `responsive`, `icon`, or `wordmark` modes with `>=44×44px` link targets. |
| `Button` | `primary`, `secondary`, and `ghost` variants; `>=44×44px` hit box; disables and sets `aria-busy="true"` while `loading`. |
| `TextField` | Pairs visible `<label>` with `<input>`, links helper and error elements via `aria-describedby`, sets `aria-invalid`, and supports `mono` mode for university IDs. |
| `PasswordField` | Adds a `44×44px` show/hide toggle button with `aria-pressed` and descriptive `aria-label` (`"Show password"` / `"Hide password"`). |
| `Checkbox` | Provides a `44×44px` touch target wrapper around `<input type="checkbox">` with linked helper/error announcements. |
| `FormError` | Form-level `role="alert"` banner combining `--danger` border, warning icon, and `--danger-text` copy. |
| `Card` | `12px`-radius `--surface` container bordered by `--border`. |
| `Sidebar` | Collapsible (`248px` → `76px`) dark navigation rail with glowing `#B8F01E` active bar, monospace count pills, account link, and pinned student footer. |
| `ComingSoon` | Shared placeholder card for deferred routes (`/forgot-password` and post-v1 modules). |

---

## 5. UX Decisions & Dialog Accessibility

- **Mobile Navigation (`<1024px`):** Top bar displays the UniDesk lockup, quick Account link, and a `Menu` button opening a focus-managed navigation sheet (`role="dialog"`, `aria-modal="true"`, `Esc` to close and return focus to trigger), paired with a 4-item bottom tab bar.
- **Confirmation Dialogs (`/account` Delete Account & destructive actions):** Require explicit confirmation (`DELETE` + current password), trap/move focus to the dialog on open, close with `Esc` or the `44×44px` close button, and return focus to the triggering button.
- **PWA & Offline Fallback:** `manifest.ts` uses `/brand/logo.svg`, transparent `192×192` / `512×512` PNGs, and `#0F1014` maskable icons; `sw.js` caches only the app shell (`/`, `/offline`, `/brand/logo.svg`) and never caches `/api/` or personal data. `InstallAppBanner` appears only after a prior visit and can be dismissed.
- **PWA Logo Dot Contrast:** The `#F2F2F0` dot in `logo.svg` has a **16.96 : 1** contrast ratio against `#0F1014` (dark tile, passes 3:1+ non-text UI) and **1.12 : 1** against `#FFFFFF` (white launcher). The dot is intentionally designed for dark launchers (`#0F1014` maskable background).
- **Saved Links (`/links`) Extra Feature:** Saved Links is an extra student productivity module added beyond the zip baseline, persisted in PostgreSQL (`saved_links`) with quick-paste type detection, pinning, and bulk sharing.
- **Legal Pages Note (`/privacy`, `/terms`):** Privacy Policy and Terms of Use match the reference text and are marked for formal lawyer review before public production launch.
- **Contrast Verification:** All new interactive controls (`--text` `#F2F2F0` on `--surface` `#171920` = 15.69:1, `--on-accent` `#0F1014` on `--accent` `#B8F01E` = 14.05:1, `--danger-text` `#FF8A80` on `--surface` `#171920` = 7.69:1) meet WCAG 2.2 AA/AAA.
