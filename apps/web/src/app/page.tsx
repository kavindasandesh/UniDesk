import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@unidesk/ui/Card";
import { Logo } from "@unidesk/ui/Logo";

export const metadata: Metadata = {
  title: "UniDesk — Your Whole Uni Life, On One Desk",
  description:
    "Manage group projects, discover internships, track deadlines, share study resources, explore campus events, and calculate your GPA.",
  openGraph: {
    title: "UniDesk — Your Whole Uni Life, On One Desk",
    description:
      "Manage group projects, discover internships, track deadlines, share study resources, explore campus events, and calculate your GPA.",
    type: "website",
  },
};

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <header className="flex h-[72px] items-center justify-between border-b border-[var(--border)] bg-[var(--bg)] px-6">
        <Logo variant="responsive" size="sm" href="/" />

        <nav aria-label="Account navigation" className="flex items-center gap-3">
          <Link
            href="/login"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-[16px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            Log In
          </Link>
          <Link
            href="/signup"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] bg-[var(--accent)] px-4 py-2.5 text-[16px] font-semibold text-[var(--on-accent)] no-underline transition-[filter] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            Get Started
          </Link>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col justify-center gap-8 px-6 py-12">
        <div className="flex flex-col items-start gap-4">
          <h1 className="font-[family-name:var(--font-brand)] text-[32px] font-extrabold leading-[1.15] tracking-tight text-[var(--text)] sm:text-[40px]">
            Your Whole Uni Life... On One Desk
          </h1>
          <p className="prose-measure text-[16px] leading-relaxed text-[var(--text-muted)]">
            Manage Group Projects, Discover Internships, Track Deadlines, Share Study Resources, Explore Campus Events, and Make the Most of Your University Journey — All in One Place.
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] bg-[var(--accent)] px-6 py-2.5 text-[16px] font-semibold text-[var(--on-accent)] no-underline transition-[filter] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              Create Free Account
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-6 py-2.5 text-[16px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              Log In
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className="flex flex-col gap-2">
            <h2 className="text-[20px] font-semibold text-[var(--text)]">
              Internships
            </h2>
            <p className="text-[16px] text-[var(--text-muted)]">
              Discover industrial training opportunities and graduate jobs that match your interests.
            </p>
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="text-[20px] font-semibold text-[var(--text)]">
              Manage Projects
            </h2>
            <p className="text-[16px] text-[var(--text-muted)]">
              Plan group projects, organize tasks, and keep track of your team progress.
            </p>
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="text-[20px] font-semibold text-[var(--text)]">
              University Events
            </h2>
            <p className="text-[16px] text-[var(--text-muted)]">
              Stay updated on upcoming university events, workshops, and hackathons.
            </p>
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="text-[20px] font-semibold text-[var(--text)]">
              GPA &amp; Study Tools
            </h2>
            <p className="text-[16px] text-[var(--text-muted)]">
              Track semester GPA across scales, share notes and resources, and edit PDFs in Studio.
            </p>
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="text-[20px] font-semibold text-[var(--text)]">
              Campus News &amp; Chess
            </h2>
            <p className="text-[16px] text-[var(--text-muted)]">
              Read campus announcements, browse Sri Lankan universities, and play chess with peers.
            </p>
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="text-[20px] font-semibold text-[var(--text)]">
              PDF Studio &amp; Scanner
            </h2>
            <p className="text-[16px] text-[var(--text-muted)]">
              Merge, split, rotate, compress, watermark, and scan documents right in your browser.
            </p>
          </Card>
        </div>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] px-6 py-6">
        <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-4 text-[14px] text-[var(--text-muted)]">
          <span>UniDesk — Sri Lankan University Student Workspace</span>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4">
            <Link href="/universities" className="hover:text-[var(--text)] underline">
              Universities
            </Link>
            <Link href="/about" className="hover:text-[var(--text)] underline">
              About
            </Link>
            <Link href="/privacy" className="hover:text-[var(--text)] underline">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[var(--text)] underline">
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
