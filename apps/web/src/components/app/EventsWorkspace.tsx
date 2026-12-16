"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { FormError } from "@unidesk/ui/FormError";
import { bookEventTicketAction, createEventAction } from "@/lib/events/actions";

const EVENT_CATEGORIES = [
  "Workshop",
  "Talk & seminar",
  "Hackathon & competition",
  "Concert & show",
  "Sports",
  "Career fair",
  "Exhibition",
  "Club event",
  "Cultural & festival",
  "Volunteering",
  "Other",
] as const;

export interface EventRecord {
  id: string;
  title: string;
  category: string;
  university: string;
  district: string;
  venue: string;
  startsAt: Date | string;
  description: string;
  ticketPriceLkr: number;
  seatLimit: number;
  seatsSold: number;
}

export interface TicketRecord {
  id: string;
  eventId: string;
  quantity: number;
  ticketCode: string;
}

export function EventsWorkspace({
  initialEvents,
  initialTickets,
}: {
  initialEvents: EventRecord[];
  initialTickets: TicketRecord[];
}) {
  const router = useRouter();
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("Workshop");
  const [university, setUniversity] = useState("");
  const [venue, setVenue] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [ticketPriceLkr, setTicketPriceLkr] = useState("0");
  const [seatLimit, setSeatLimit] = useState("100");
  const [description, setDescription] = useState("");

  const filtered = useMemo(() => {
    if (categoryFilter === "all") return initialEvents;
    return initialEvents.filter((e) => e.category === categoryFilter);
  }, [initialEvents, categoryFilter]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createEventAction({
      title,
      category,
      university,
      venue,
      startsAt,
      ticketPriceLkr: Number(ticketPriceLkr) || 0,
      seatLimit: Number(seatLimit) || 100,
      description,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setShowCreate(false);
    setTitle("");
    setVenue("");
    setDescription("");
    setNotice("Event published.");
    router.refresh();
  };

  const handleBook = async (eventId: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    const res = await bookEventTicketAction({ eventId, quantity: 1 });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice(`Ticket booked! Code: ${res.ticketCode}`);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[var(--text)]">
            Campus Events &amp; Tickets
          </h1>
          <p className="mt-1 text-[15px] text-[var(--text-muted)]">
            Discover workshops, hackathons, and university events across Sri Lanka.
          </p>
        </div>
        <Button type="button" onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? "Close Form" : "+ Host Event"}
        </Button>
      </div>

      <FormError message={error} />
      {notice && (
        <div
          role="status"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 font-mono text-[14px] text-[var(--accent)]"
        >
          {notice}
        </div>
      )}

      {showCreate && (
        <Card>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event title"
              required
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="University or institute"
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <input
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Venue (e.g. Civil Auditorium)"
              required
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              required
              aria-label="Event date and time"
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 font-mono text-[14px] text-[var(--text)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={ticketPriceLkr}
                onChange={(e) => setTicketPriceLkr(e.target.value)}
                placeholder="Price (LKR)"
                aria-label="Ticket price LKR"
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 font-mono text-[14px] text-[var(--text)]"
              />
              <input
                type="number"
                min={1}
                value={seatLimit}
                onChange={(e) => setSeatLimit(e.target.value)}
                placeholder="Seats"
                aria-label="Seat limit"
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 font-mono text-[14px] text-[var(--text)]"
              />
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Event details"
              rows={3}
              className="sm:col-span-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[15px] text-[var(--text)]"
            />
            <div>
              <Button type="submit" loading={busy}>
                Publish Event
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          className={`min-h-[44px] rounded-full border px-4 text-[13px] font-medium ${
            categoryFilter === "all"
              ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
          }`}
        >
          All
        </button>
        {EVENT_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategoryFilter(c)}
            className={`min-h-[44px] rounded-full border px-4 text-[13px] font-medium ${
              categoryFilter === c
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <p className="text-[15px] text-[var(--text-muted)]">
            No upcoming events in this category yet.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((ev) => {
            const seatsLeft = Math.max(0, ev.seatLimit - ev.seatsSold);
            return (
              <Card key={ev.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[12px] text-[var(--accent)]">
                      {ev.category}
                    </span>
                    <span className="font-mono text-[13px] text-[var(--text-muted)]">
                      {ev.ticketPriceLkr === 0
                        ? "Free"
                        : `LKR ${ev.ticketPriceLkr.toLocaleString()}`}
                    </span>
                  </div>
                  <h2 className="text-[18px] font-semibold text-[var(--text)]">
                    <Link
                      href={`/events/${ev.id}`}
                      className="text-[var(--text)] no-underline hover:text-[var(--accent)] hover:underline"
                    >
                      {ev.title}
                    </Link>
                  </h2>
                  <p className="text-[14px] text-[var(--text-muted)]">
                    {ev.venue}
                    {ev.university ? ` · ${ev.university}` : ""}
                  </p>
                  <p className="font-mono text-[13px] text-[var(--text-muted)]">
                    {new Date(ev.startsAt).toLocaleString()} · {seatsLeft} seats left
                  </p>
                  {ev.description && (
                    <p className="text-[14px] text-[var(--text-muted)]">
                      {ev.description}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  disabled={seatsLeft <= 0 || busy}
                  onClick={() => handleBook(ev.id)}
                >
                  {seatsLeft > 0 ? "Book Ticket" : "Sold Out"}
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {initialTickets.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">My Tickets</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {initialTickets.map((t) => {
              const ev = initialEvents.find((e) => e.id === t.eventId);
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2"
                >
                  <span className="text-[14px] text-[var(--text)]">
                    {ev?.title ?? "Event Ticket"} (×{t.quantity})
                  </span>
                  <span className="font-mono text-[13px] text-[var(--accent)]">
                    {t.ticketCode}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
