import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@unidesk/ui/Card";
import { Logo } from "@unidesk/ui/Logo";

export const metadata: Metadata = {
  title: "Free Document Scanner & PDF Tools for Students — UniDesk",
  description:
    "Scan documents with your camera and merge, split, organize, compress, watermark, or convert PDFs in your browser with zero server uploads.",
  openGraph: {
    title: "Free Document Scanner & PDF Tools for Students — UniDesk",
    description:
      "Browser-only document scanner and PDF tools built for university students.",
    type: "website",
  },
};

const TOOLS = [
  ["Scan document", "Use your camera, detect and adjust the four page corners, and save a flat PDF or image."],
  ["Images to PDF", "Turn JPG and PNG photos of handwritten notes or lab sheets into an A4 or Letter PDF."],
  ["Merge PDFs", "Combine assignments, cover pages, and appendices in the exact order you choose."],
  ["Split or extract pages", "Pick pages visually or enter page ranges to save one or multiple PDFs."],
  ["Organize pages", "Rotate individual pages, reorder thumbnails, or delete unwanted pages."],
  ["Compress PDF", "Shrink large scanned PDFs for LMS and email upload limits."],
  ["PDF to images", "Export every page of a PDF as high-resolution JPG or PNG images."],
  ["Watermark PDF", "Stamp diagonal text across every page before sharing drafts."],
] as const;

export default function PdfToolsPublicPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo variant="responsive" size="sm" href="/" />
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 text-[14px] font-medium text-[var(--text)] no-underline"
            >
              Log In
            </Link>
            <Link
              href="/studio"
              className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent-fill)] px-4 text-[14px] font-semibold text-[var(--on-accent-fill)] no-underline"
            >
              Open Document Studio
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
        <div className="space-y-3">
          <h1 className="text-[32px] font-bold tracking-tight text-[var(--text)]">
            Free Document Scanner &amp; PDF Tools
          </h1>
          <p className="max-w-[70ch] text-[16px] leading-relaxed text-[var(--text-muted)]">
            Scan with your phone or laptop camera, then merge, split, organize, compress, and
            convert PDFs for assignments and internship applications. Everything runs locally in
            your browser — files never leave your device.
          </p>
          <div className="pt-2">
            <Link
              href="/studio"
              className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent-fill)] px-5 text-[15px] font-semibold text-[var(--on-accent-fill)] no-underline"
            >
              Launch Document Studio →
            </Link>
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map(([title, desc]) => (
            <Card key={title} className="space-y-2 p-5">
              <h2 className="text-[17px] font-semibold text-[var(--text)]">{title}</h2>
              <p className="text-[14px] leading-relaxed text-[var(--text-muted)]">{desc}</p>
            </Card>
          ))}
        </section>
      </main>
    </div>
  );
}
