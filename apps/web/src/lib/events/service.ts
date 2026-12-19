import { randomBytes } from "node:crypto";
import { and, eq, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@unidesk/db";
import { events, eventTickets } from "@unidesk/db/schema";

export const bookTicketSchema = z.object({
  eventId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(5).default(1),
});

/**
 * Atomically reserves seats and issues a ticket. The conditional UPDATE only
 * matches while `seats_sold + quantity <= seat_limit`, so concurrent buyers
 * of the last seat cannot oversell: Postgres serialises on the event row and
 * re-evaluates the predicate for the second writer.
 */
export async function bookEventTicket(
  userId: string,
  input: z.input<typeof bookTicketSchema>,
) {
  const parsed = bookTicketSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid ticket quantity." };
  }

  const ticketCode = `UD-${randomBytes(4).toString("hex").toUpperCase()}`;

  const ticket = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(events)
      .set({ seatsSold: sql`${events.seatsSold} + ${parsed.data.quantity}` })
      .where(
        and(
          eq(events.id, parsed.data.eventId),
          eq(events.status, "published"),
          lte(sql`${events.seatsSold} + ${parsed.data.quantity}`, events.seatLimit),
        ),
      )
      .returning({ id: events.id });

    if (!updated) return null;

    const [row] = await tx
      .insert(eventTickets)
      .values({
        eventId: parsed.data.eventId,
        userId,
        quantity: parsed.data.quantity,
        ticketCode,
      })
      .returning();
    return row!;
  });

  if (!ticket) {
    return {
      ok: false as const,
      error: "Not enough seats available for this event.",
    };
  }
  return { ok: true as const, ticketCode: ticket.ticketCode };
}
