# UniDesk Auth UX Patterns (`media_1796915752926_0f3ced49.mp4`)

Analysis of the attached reference video (*Interactive Login Page*, duration `00:05`) and the decisions applied to `/login` and `/signup`.

---

## 1. Extracted Video Patterns & Decisions

| Timestamp | UX Pattern Observed | Decision | Reasoning |
|---|---|---|---|
| `00:00` | **Full-screen two-panel split auth layout with acrylic material**: active form half paired directly with a full-height curved acrylic welcome panel across the entire viewport (`100vw × 100vh`). | **Implement adapted** | Expands edge-to-edge across the viewport using dark frosted acrylic (`backdrop-filter: blur(5–24px) saturate(140–155%)`, micro-grain noise, 1px specular inner highlight, and `/brand/auth-acrylic-bg.jpg` refracting behind the curved welcome tile half while feathering seamlessly into the `#0F1014` grid on the form half) while maintaining `7.08:1–16.96:1` WCAG AA/AAA text contrast. |
| `00:00`–`00:01` | **Curved inner panel arch & contextual switch CTA** (`Hello, Student!` + `Sign up` on `/login`; `Welcome Back!` + `Log in` on `/signup`). | **Implement adapted** | Uses a full-height `144px` curved inner arch accented with a `2px` `--accent` (`#B8F01E`) edge and an outlined `>=44×44px` switch `<Link>` that fills with `--accent` / `--on-accent` (`#0F1014`) on hover. |
| `00:00`–`00:01`, `00:02`–`00:03` | **Horizontal sliding panel swap & curve morph** when switching between Sign In (form left, curved panel right) and Sign Up (curved panel left, form right). | **Implement adapted** | Implemented via a persistent `src/app/(auth)/layout.tsx` (`AuthSplitLayout`) using a `250ms` FLIP Web Animations transition (`translateX` + morphing `border-radius`) across real `/login` and `/signup` routes so URLs and Browser Back/Forward work natively. |
| `00:01`, `00:03` | **Keeping both Sign In and Create Account forms mounted in one DOM** and hiding the inactive form via `opacity: 0` / `z-index`. | **Reject** | Exposes hidden form controls to screen readers or breaks keyboard `Tab` order. Using App Router's persistent `(auth)/layout.tsx` mounts only the active route's form in the DOM while still animating the panel slide seamlessly. |
| `00:00`–`00:05` | **Purple gradient panel, light white card, and Montserrat typography**. | **Reject** | Overridden by UniDesk dark-theme tokens (`#0F1014`, `#171920`, `#1E2129`, `#B8F01E` lime accent, `#D92D20` / `#FF8A80` errors) and self-hosted `Inter`, `Nunito` (logo only), and `JetBrains Mono` (IDs/dates). |
| `00:00`, `00:01`, `00:04` | **Social OAuth icon row** (`G+`, `f`, `GitHub`, `in`) above email/password. | **Reject** | Out of scope for UniDesk v1 (Auth.js Credentials with University ID or email + password) and forbidden by the branch rule against adding extra fields/controls. |
| `00:01`–`00:02` | **Button hover & active feedback** on primary and secondary CTAs. | **Implement adapted** | Applied `150ms` hover transitions on `Button` and route links (`44×44px` minimum target), paired with `aria-busy="true"` and disabled state during async mock calls (`600ms`). |
| `00:00`, `00:04` | **Static form inputs without inline validation, error banners, or focus redirection**. | **Implement adapted (WCAG 2.2 AA)** | Enhanced with Zod validation, `shouldFocusError` + `setFocus` moving focus to the first invalid field on failed submit, `role="alert"` (`FormError`), `aria-invalid`, `aria-describedby`, and icon + border + `--danger-text` (`#FF8A80`) so errors never rely on colour alone. |
| `00:00`, `00:03` | **"Forgot Your Password?" inline link** above the Sign In submit button. | **Implement as shown (adapted to tokens)** | Retained on `/login` linking to `/forgot-password` (`ComingSoon`) with a `44×44px` minimum hit target and `#B8F01E` `:focus-visible` ring. |

---

## 2. Keyboard, Motion & Screen-Reader Guarantees

1. **Full keyboard parity & visual Tab order:** In the settled state, DOM order matches visual order on both viewports (`/login`: Form left/top -> Welcome panel right/bottom; `/signup`: Welcome panel left/top -> Form right/bottom). Every action works via `Tab`, `Shift+Tab`, `Enter`, and `Space`.
2. **Focus on first invalid field:** Submitting an invalid form moves keyboard focus to the first invalid input, including server/mock-returned field errors such as a taken university ID.
3. **Live announcements:** Form-level errors render inside `FormError` (`role="alert"`), and status confirmations render inside `role="status"` (`aria-live="polite"`).
4. **Reduced motion (`prefers-reduced-motion: reduce`):** `AuthSplitLayout` checks `window.matchMedia("(prefers-reduced-motion: reduce)")` and skips the `250ms` FLIP panel slide completely, switching layouts instantaneously alongside the CSS `@media (prefers-reduced-motion: reduce)` rule in `src/app/globals.css`.
