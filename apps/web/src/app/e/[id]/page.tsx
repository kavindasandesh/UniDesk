import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@unidesk/ui/Logo";
import { EventDetailView } from "@/components/app/EventDetailView";
import { getPublishedEventById } from "@/lib/events/actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const event = await getPublishedEventById(id).catch(() => null);
  if (!event) {
    return { title: "Event Not Found — UniDesk" };
  }
  return {
    title: `${event.title} — UniDesk Events`,
    description: `${event.venue}${event.university ? ` · ${event.university}` : ""}`,
  };
}

export default async function PublicShareEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await getPublishedEventById(id).catch(() => null);
  if (!event) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Logo variant="responsive" size="sm" href="/" />
          <Link
            href="/events"
            className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[var(--accent)] px-4 text-[14px] font-semibold text-[var(--on-accent)] no-underline"
          >
            All Campus Events
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <EventDetailView event={event} />
      </main>
    </div>
  );
}
