"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { FormError } from "@unidesk/ui/FormError";
import { bookEventTicketAction } from "@/lib/events/actions";

export interface EventDetailItem {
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

export function EventDetailView({ event }: { event: EventDetailItem }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const seatsLeft = Math.max(0, event.seatLimit - event.seatsSold);
  const startDate = new Date(event.startsAt);

  const handleBook = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    const res = await bookEventTicketAction({ eventId: event.id, quantity: 1 });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice(`Ticket booked! Code: ${res.ticketCode}`);
    router.refresh();
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/events/${event.id}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setNotice(`Event link copied: ${shareUrl}`);
        return;
      }
      setNotice(`Copy this link to share: ${shareUrl}`);
    } catch {
      setNotice(`Copy this link to share: ${shareUrl}`);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/events"
        className="inline-flex min-h-[44px] items-center text-[14px] font-medium text-[var(--accent)] no-underline hover:underline"
      >
        ← Back to Campus Events
      </Link>

      <FormError message={error} />
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-4 py-3 font-mono text-[14px] text-[var(--accent)]"
        >
          {notice}
        </div>
      )}

      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 text-[12px] font-medium text-[var(--accent)]">
            {event.category}
          </span>
          <span className="font-mono text-[13px] text-[var(--text-muted)]">
            {seatsLeft} / {event.seatLimit} seats remaining
          </span>
        </div>

        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[var(--text)]">
            {event.title}
          </h1>
          <p className="mt-2 text-[15px] text-[var(--text-muted)]">
            {event.venue}
            {event.university ? ` · ${event.university}` : ""}
            {event.district ? ` · ${event.district}` : ""}
          </p>
          <p className="mt-1 font-mono text-[14px] text-[var(--text)]">
            {startDate.toLocaleDateString()} · {startDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>

        {event.description && (
          <p className="prose-measure whitespace-pre-wrap text-[16px] text-[var(--text-muted)]">
            {event.description}
          </p>
        )}

        <div className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-4">
          <h2 className="text-[15px] font-semibold text-[var(--text)]">Ticket Types</h2>
          <div className="mt-2 flex items-center justify-between text-[14px]">
            <span className="text-[var(--text-muted)]">
              {event.ticketPriceLkr === 0 ? "Free Student Pass" : "Standard Admission"}
            </span>
            <span className="font-mono font-semibold text-[var(--text)]">
              {event.ticketPriceLkr === 0
                ? "Free"
                : `LKR ${event.ticketPriceLkr.toLocaleString()}`}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            disabled={seatsLeft <= 0}
            loading={busy}
            onClick={handleBook}
          >
            {seatsLeft > 0 ? "Book Ticket" : "Sold Out"}
          </Button>
          <Button type="button" variant="secondary" onClick={handleShare}>
            Share Event
          </Button>
        </div>
      </Card>
    </div>
  );
}
