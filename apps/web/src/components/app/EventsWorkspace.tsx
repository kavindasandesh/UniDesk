"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { PageHeroBanner } from "@/components/app/PageHeroBanner";
import { FormError } from "@unidesk/ui/FormError";
import { bookEventTicketAction, createEventAction } from "@/lib/events/actions";
import { SL_DISTRICTS } from "@/lib/lanka/institutions";
import { useWorkspaceUx } from "@/components/app/WorkspaceUxProvider";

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
  const { openReportModal, copyToClipboard, toast } = useWorkspaceUx();
  const [activeTab, setActiveTab] = useState<"browse" | "tickets">("browse");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [districtFilter, setDistrictFilter] = useState<string>("all");
  const [timeFilter, setTimeFilter] = useState<"upcoming" | "week" | "past" | "all">("upcoming");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("Workshop");
  const [university, setUniversity] = useState("");
  const [district, setDistrict] = useState("");
  const [venue, setVenue] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [ticketPriceLkr, setTicketPriceLkr] = useState("0");
  const [seatLimit, setSeatLimit] = useState("100");
  const [description, setDescription] = useState("");

  const [nowMs] = useState(() => Date.now());

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const weekEnd = nowMs + 7 * 24 * 60 * 60 * 1000;
    return initialEvents.filter((e) => {
      if (categoryFilter !== "all" && e.category !== categoryFilter) return false;
      if (districtFilter !== "all" && e.district !== districtFilter) return false;
      const startMs = new Date(e.startsAt).getTime();
      if (timeFilter === "upcoming" && startMs < nowMs) return false;
      if (timeFilter === "week" && (startMs < nowMs || startMs > weekEnd)) return false;
      if (timeFilter === "past" && startMs >= nowMs) return false;
      if (
        q &&
        !e.title.toLowerCase().includes(q) &&
        !e.venue.toLowerCase().includes(q) &&
        !e.university.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [initialEvents, categoryFilter, districtFilter, timeFilter, searchQuery, nowMs]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createEventAction({
      title,
      category,
      university,
      district,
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
    toast("Ticket booked!", "info");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <PageHeroBanner
        image="/images/lecture-qa.jpg"
        kicker="Workshops · hackathons · talks · campus tickets"
        titlePrefix="Uni"
        titleBold="Events"
        subtitle="Discover workshops, hackathons, and university events across Sri Lanka."
        actions={
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex h-[46px] items-center rounded-full bg-[var(--accent-fill)] px-5 text-[13.5px] font-bold text-[var(--on-accent-fill)] transition-[filter] hover:brightness-95"
          >
            {showCreate ? "Close Form" : "+ Host Event"}
          </button>
        }
      />

      <div role="tablist" aria-label="Events sections" className="flex flex-wrap gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "browse"}
          onClick={() => setActiveTab("browse")}
          className={`h-[44px] cursor-pointer rounded-full px-5 text-[13.5px] font-semibold transition-colors ${
            activeTab === "browse"
              ? "bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
              : "bg-[var(--soft)] text-[var(--text)] hover:bg-[var(--surface-hover)]"
          }`}
        >
          Browse Events ({initialEvents.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "tickets"}
          onClick={() => setActiveTab("tickets")}
          className={`min-h-[44px] rounded-[8px] border px-4 text-[14px] font-medium ${
            activeTab === "tickets"
              ? "border-[var(--accent)] bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
          }`}
        >
          My Tickets ({initialTickets.length})
        </button>
      </div>

      <FormError message={error} />
      {notice && (
        <div
          role="status"
          className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-4 py-3 font-mono text-[14px] text-[var(--accent)]"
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
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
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
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              aria-label="Event district"
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            >
              <option value="">District (optional)</option>
              {SL_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Venue (e.g. Civil Auditorium)"
              required
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              required
              aria-label="Event date and time"
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 font-mono text-[14px] text-[var(--text)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={ticketPriceLkr}
                onChange={(e) => setTicketPriceLkr(e.target.value)}
                placeholder="Price (LKR)"
                aria-label="Ticket price LKR"
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 font-mono text-[14px] text-[var(--text)]"
              />
              <input
                type="number"
                min={1}
                value={seatLimit}
                onChange={(e) => setSeatLimit(e.target.value)}
                placeholder="Seats"
                aria-label="Seat limit"
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 font-mono text-[14px] text-[var(--text)]"
              />
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Event details"
              rows={3}
              className="sm:col-span-2 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3 text-[15px] text-[var(--text)]"
            />
            <div>
              <Button type="submit" loading={busy}>
                Publish Event
              </Button>
            </div>
          </form>
        </Card>
      )}

      {activeTab === "tickets" ? (
        <Card className="space-y-3">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">My Tickets</h2>
          {initialTickets.length === 0 ? (
            <p className="text-[14px] text-[var(--text-muted)]">
              No tickets booked yet. Browse upcoming events to reserve your seat.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {initialTickets.map((t) => {
                const ev = initialEvents.find((e) => e.id === t.eventId);
                return (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-2"
                  >
                    <div>
                      <div className="text-[14px] font-medium text-[var(--text)]">
                        {ev?.title ?? "Event Ticket"} (×{t.quantity})
                      </div>
                      {ev && (
                        <div className="text-[12px] text-[var(--text-muted)]">
                          {ev.venue} · {new Date(ev.startsAt).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                    <span className="font-mono text-[13px] text-[var(--accent)]">
                      {t.ticketCode}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events, venues, or universities..."
              aria-label="Search events"
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)]"
            />
            <select
              value={timeFilter}
              onChange={(e) =>
                setTimeFilter(e.target.value as "upcoming" | "week" | "past" | "all")
              }
              aria-label="Filter by time"
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)]"
            >
              <option value="upcoming">Upcoming</option>
              <option value="week">This week</option>
              <option value="past">Past events</option>
              <option value="all">All dates</option>
            </select>
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              aria-label="Filter by district"
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)]"
            >
              <option value="all">All districts</option>
              {SL_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          className={`min-h-[44px] rounded-full border px-4 text-[13px] font-medium ${
            categoryFilter === "all"
              ? "border-[var(--accent)] bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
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
                ? "border-[var(--accent)] bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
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

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    disabled={seatsLeft <= 0 || busy}
                    onClick={() => handleBook(ev.id)}
                  >
                    {seatsLeft > 0 ? "Book Ticket" : "Sold Out"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() =>
                      copyToClipboard(
                        `${window.location.origin}/events/${ev.id}`,
                        "Event link copied",
                      )
                    }
                  >
                    Share
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() =>
                      openReportModal({
                        targetType: "event",
                        targetId: ev.id,
                        targetTitle: ev.title,
                      })
                    }
                  >
                    Report
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
}
