import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { SignUpForm } from "@/components/auth/SignUpForm";
import {
  Button,
  Card,
  Checkbox,
  ComingSoon,
  FormError,
  Logo,
  PasswordField,
  Sidebar,
  TextField,
} from "@/components/ui";
import { universityConfig } from "@/config/university";

export const metadata: Metadata = {
  title: "Design System Preview (Dev Only)",
  robots: { index: false, follow: false },
};

const COLOUR_TOKENS = [
  {
    name: "--bg",
    hex: "#0F1014",
    usage: "Primary page background (60% canvas)",
    contrast: "16.96:1 with --text",
  },
  {
    name: "--surface",
    hex: "#171920",
    usage: "Cards, sidebar, split brand panel",
    contrast: "15.66:1 with --text",
  },
  {
    name: "--surface-2",
    hex: "#1E2129",
    usage: "Form inputs, secondary buttons, active nav surface",
    contrast: "14.36:1 with --text",
  },
  {
    name: "--border",
    hex: "#22252F",
    usage: "Hairline card, input, and divider borders",
    contrast: "Structural border token",
  },
  {
    name: "--text",
    hex: "#F2F2F0",
    usage: "Primary warm alabaster text and headings",
    contrast: "16.96:1 on --bg",
  },
  {
    name: "--text-muted",
    hex: "#9CA3AF",
    usage: "Secondary copy, helper text, inactive nav labels",
    contrast: "7.49:1 on --bg · 6.34:1 on --surface-2",
  },
  {
    name: "--accent",
    hex: "#B8F01E",
    usage: "Primary CTA buttons, focus rings, active nav bar, progress only",
    contrast: "14.05:1 with --on-accent",
  },
  {
    name: "--on-accent",
    hex: "#0F1014",
    usage: "Text and icons placed on --accent lime fills",
    contrast: "14.05:1 on --accent",
  },
  {
    name: "--danger",
    hex: "#D92D20",
    usage: "Invalid input borders, alert container borders",
    contrast: "3.93:1 on --bg (non-text UI)",
  },
  {
    name: "--danger-text",
    hex: "#FF8A80",
    usage: "Inline validation messages and FormError copy",
    contrast: "8.33:1 on --bg · 7.69:1 on --surface",
  },
  {
    name: "--warning",
    hex: "#FFB84D",
    usage: "Closing-soon deadline indicators",
    contrast: "11.06:1 on --bg",
  },
  {
    name: "--focus",
    hex: "#B8F01E",
    usage: "2px keyboard :focus-visible outline across all controls",
    contrast: "14.05:1 on --bg",
  },
] as const;

const TYPE_SCALE = [
  { px: 40, label: "Display / Brand Hero", font: "brand", sample: "Your whole uni life, on one desk." },
  { px: 32, label: "Section Hero", font: "brand", sample: "UniDesk Career Hub" },
  { px: 24, label: "Page & Card Heading (H1)", font: "ui", sample: "Create your student account" },
  { px: 18, label: "Section Heading (H2)", font: "ui", sample: "Verified internships & industrial training" },
  { px: 16, label: "Body Minimum & Input Value", font: "ui", sample: "Log in with either your university registration ID or your campus email address." },
  { px: 14, label: "Field Label & Helper Copy", font: "ui", sample: "8 to 128 characters, with at least one letter and one number." },
  { px: 12, label: "Mono Metadata, IDs & Badges", font: "mono", sample: `${universityConfig.example} · 12 open · Closes 2026-12-24` },
] as const;

const SPACING_SCALE = [4, 8, 12, 16, 24, 32, 48, 64] as const;

export default function DesignPreviewPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] px-4 py-8 text-[var(--text)] sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-12">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <Logo variant="lockup" size="md" href="/" />
              <span className="rounded-[999px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[12px] text-[var(--text-muted)]">
                DEV ONLY · /dev/design
              </span>
            </div>
            <h1 className="text-[32px] font-bold leading-tight">
              UniDesk Design System & Auth Preview
            </h1>
            <p className="prose-measure text-[16px] text-[var(--text-muted)]">
              Development-only living specification for tokens, typography,
              brand lockups, accessible UI primitives, sidebar states, and
              authentication forms. Returns 404 in production builds.
            </p>
          </div>
        </header>

        {/* 1. Colour Tokens */}
        <section aria-labelledby="sec-tokens" className="flex flex-col gap-4">
          <h2 id="sec-tokens" className="text-[24px] font-semibold">
            1. Colour Tokens
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {COLOUR_TOKENS.map((token) => (
              <Card key={token.name} className="flex flex-col gap-3 p-4">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-12 w-12 shrink-0 rounded-[8px] border border-[var(--border)]"
                    style={{ backgroundColor: token.hex }}
                  />
                  <div>
                    <p className="font-mono text-[14px] font-medium text-[var(--text)]">
                      {token.name}
                    </p>
                    <p className="font-mono text-[12px] text-[var(--text-muted)]">
                      {token.hex}
                    </p>
                  </div>
                </div>
                <p className="text-[14px] text-[var(--text)]">{token.usage}</p>
                <p className="font-mono text-[12px] text-[var(--text-muted)]">
                  {token.contrast}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* 2. Spacing & Radii */}
        <section aria-labelledby="sec-spacing" className="flex flex-col gap-4">
          <h2 id="sec-spacing" className="text-[24px] font-semibold">
            2. Spacing (8px Scale) & Radii
          </h2>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="flex flex-col gap-3">
              <h3 className="text-[18px] font-semibold">Spacing Scale</h3>
              <div className="flex flex-col gap-2">
                {SPACING_SCALE.map((px) => (
                  <div key={px} className="flex items-center gap-4">
                    <span className="w-14 font-mono text-[12px] text-[var(--text-muted)]">
                      {px}px
                    </span>
                    <div
                      className="h-3 rounded-[4px] bg-[var(--accent)]"
                      style={{ width: px * 3 }}
                    />
                  </div>
                ))}
              </div>
            </Card>

            <Card className="flex flex-col gap-4">
              <h3 className="text-[18px] font-semibold">Border Radii</h3>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-20 w-36 flex-col items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)]">
                  <span className="font-mono text-[12px]">8px</span>
                  <span className="text-[12px] text-[var(--text-muted)]">
                    Inputs & Buttons
                  </span>
                </div>
                <div className="flex h-20 w-36 flex-col items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)]">
                  <span className="font-mono text-[12px]">12px</span>
                  <span className="text-[12px] text-[var(--text-muted)]">
                    Cards & Panels
                  </span>
                </div>
                <div className="flex h-12 w-36 flex-col items-center justify-center rounded-[999px] border border-[var(--border)] bg-[var(--surface-2)]">
                  <span className="font-mono text-[12px]">999px · Pills</span>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* 3. Typography */}
        <section aria-labelledby="sec-type" className="flex flex-col gap-4">
          <h2 id="sec-type" className="text-[24px] font-semibold">
            3. Type Scale (Nunito · Inter · JetBrains Mono)
          </h2>
          <Card className="flex flex-col divide-y divide-[var(--border)]">
            {TYPE_SCALE.map((row) => (
              <div
                key={row.px}
                className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3 font-mono text-[12px] text-[var(--text-muted)]">
                  <span>{row.px}px</span>
                  <span>·</span>
                  <span>--font-{row.font}</span>
                  <span>·</span>
                  <span>{row.label}</span>
                </div>
                <p
                  style={{ fontSize: `${row.px}px` }}
                  className={
                    row.font === "brand"
                      ? "font-[family-name:var(--font-brand)] font-extrabold leading-tight"
                      : row.font === "mono"
                        ? "font-mono font-medium leading-normal"
                        : "font-sans leading-snug"
                  }
                >
                  {row.sample}
                </p>
              </div>
            ))}
          </Card>
        </section>

        {/* 4. Dual-Logo System */}
        <section aria-labelledby="sec-logos" className="flex flex-col gap-4">
          <h2 id="sec-logos" className="text-[24px] font-semibold">
            4. Brand Lockup Variants (public/brand/)
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="flex flex-col items-start justify-between gap-4">
              <Logo variant="lockup" size="md" />
              <p className="font-mono text-[12px] text-[var(--text-muted)]">
                variant=&quot;lockup&quot; (logo.svg + name logo.svg)
              </p>
            </Card>
            <Card className="flex flex-col items-start justify-between gap-4">
              <Logo variant="responsive" size="sm" />
              <p className="font-mono text-[12px] text-[var(--text-muted)]">
                variant=&quot;responsive&quot; (icon &lt; 640px)
              </p>
            </Card>
            <Card className="flex flex-col items-start justify-between gap-4">
              <Logo variant="icon" size="lg" />
              <p className="font-mono text-[12px] text-[var(--text-muted)]">
                variant=&quot;icon&quot; (logo.svg 1:1 mark)
              </p>
            </Card>
            <Card className="flex flex-col items-start justify-between gap-4">
              <Logo variant="wordmark" size="md" />
              <p className="font-mono text-[12px] text-[var(--text-muted)]">
                variant=&quot;wordmark&quot; (name logo.svg)
              </p>
            </Card>
          </div>
        </section>

        {/* 5. Buttons */}
        <section aria-labelledby="sec-buttons" className="flex flex-col gap-4">
          <h2 id="sec-buttons" className="text-[24px] font-semibold">
            5. Buttons (44×44px Minimum Target)
          </h2>
          <Card className="flex flex-col gap-6">
            {(["primary", "secondary", "ghost"] as const).map((variant) => (
              <div key={variant} className="flex flex-col gap-2">
                <p className="font-mono text-[12px] uppercase text-[var(--text-muted)]">
                  {variant}
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <Button variant={variant}>Default {variant}</Button>
                  <Button variant={variant} loading loadingText="Submitting…">
                    Loading
                  </Button>
                  <Button variant={variant} disabled>
                    Disabled
                  </Button>
                </div>
              </div>
            ))}
          </Card>
        </section>

        {/* 6. Form Controls & Feedback */}
        <section aria-labelledby="sec-fields" className="flex flex-col gap-4">
          <h2 id="sec-fields" className="text-[24px] font-semibold">
            6. Form Controls & Validation States
          </h2>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="flex flex-col gap-4">
              <TextField
                label="Default TextField"
                placeholder="Kavinda Perera"
                helperText="Visible label + linked aria-describedby helper text."
              />
              <TextField
                label="University ID (Mono)"
                mono
                defaultValue={universityConfig.example}
                helperText="Uses JetBrains Mono (--font-mono) for structured IDs."
              />
              <TextField
                label="Invalid TextField"
                defaultValue="EN1213"
                error={`Enter a valid university ID (for example, ${universityConfig.example}).`}
              />
              <TextField
                label="Disabled TextField"
                defaultValue="student@unidesk.lk"
                disabled
              />
            </Card>

            <Card className="flex flex-col gap-4">
              <PasswordField
                label="PasswordField (Interactive Toggle)"
                defaultValue="UniDesk2026"
                helperText="Toggle updates input type and aria-pressed."
              />
              <PasswordField
                label="Invalid PasswordField"
                defaultValue="short"
                error="Password must be at least 8 characters."
              />
              <Checkbox
                label="Terms and privacy agreement (valid)"
                defaultChecked
              />
              <Checkbox
                label="Terms and privacy agreement (invalid)"
                error="You must accept the terms and privacy policy."
              />
              <FormError message="University ID/email or password is incorrect." />
            </Card>
          </div>
        </section>

        {/* 7. Sidebar (Expanded & Collapsed) & ComingSoon */}
        <section id="sidebar" aria-labelledby="sec-sidebar" className="flex flex-col gap-4">
          <h2 id="sec-sidebar" className="text-[24px] font-semibold">
            7. Sidebar (Expanded & Collapsed) & ComingSoon
          </h2>
          <div className="flex flex-wrap items-stretch gap-6">
            <Sidebar
              defaultCollapsed={false}
              ariaLabel="Expanded sidebar preview"
            />
            <Sidebar
              defaultCollapsed={true}
              ariaLabel="Collapsed sidebar preview"
            />
            <div className="flex flex-1 items-center">
              <ComingSoon
                title="Projects module is coming soon"
                backHref="/dev/design"
                backLabel="Stay on preview"
              />
            </div>
          </div>
        </section>

        {/* 8. Auth Screens Live Preview */}
        <section aria-labelledby="sec-auth" className="flex flex-col gap-4">
          <h2 id="sec-auth" className="text-[24px] font-semibold">
            8. Authentication Forms (Mock API · 600ms Delay)
          </h2>
          <p className="text-[14px] text-[var(--text-muted)]">
            Demo mock account:{" "}
            <span className="font-mono text-[var(--text)]">
              {universityConfig.example}
            </span>{" "}
            or{" "}
            <span className="font-mono text-[var(--text)]">
              student@unidesk.lk
            </span>{" "}
            with password{" "}
            <span className="font-mono text-[var(--text)]">UniDesk2026</span>.
          </p>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <Card className="flex flex-col gap-4">
              <h3 className="text-[18px] font-semibold">
                Log In (/login)
              </h3>
              <LoginForm />
            </Card>
            <Card className="flex flex-col gap-4">
              <h3 className="text-[18px] font-semibold">
                Sign Up (/signup)
              </h3>
              <SignUpForm />
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
}
