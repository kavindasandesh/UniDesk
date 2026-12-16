import { notFound } from "next/navigation";
import { getPublishedEventById } from "@/lib/events/actions";
import { EventDetailView } from "@/components/app/EventDetailView";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = process.env.DATABASE_URL
    ? await getPublishedEventById(id).catch(() => null)
    : null;

  if (!event) {
    notFound();
  }

  return <EventDetailView event={event} />;
}
