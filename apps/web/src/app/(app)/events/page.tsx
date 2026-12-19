import { listEventsAndMyTickets } from "@/lib/events/actions";
import { EventsWorkspace } from "@/components/app/EventsWorkspace";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const data = process.env.DATABASE_URL
    ? await listEventsAndMyTickets().catch(() => ({ events: [], myTickets: [] }))
    : { events: [], myTickets: [] };

  return <EventsWorkspace initialEvents={data.events} initialTickets={data.myTickets} />;
}
