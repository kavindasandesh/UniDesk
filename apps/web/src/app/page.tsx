import type { Metadata } from "next";
import { and, asc, count, desc, eq, gte } from "drizzle-orm";
import { db } from "@unidesk/db";
import { events, resources, vacancies } from "@unidesk/db/schema";
import { auth } from "@/auth";
import { LandingExperience } from "@/components/public/LandingExperience";

export const dynamic = "force-dynamic";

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

export default async function HomePage() {
  const now = new Date();
  const [session, publishedEvents, publishedVacancies, availableGear, topVacancies, topEvents] =
    await Promise.all([
      auth().catch(() => null),
      db
        .select({ value: count() })
        .from(events)
        .where(eq(events.status, "published"))
        .then((r) => r[0]?.value ?? 0)
        .catch(() => 0),
      db
        .select({ value: count() })
        .from(vacancies)
        .where(eq(vacancies.status, "published"))
        .then((r) => r[0]?.value ?? 0)
        .catch(() => 0),
      db
        .select({ value: count() })
        .from(resources)
        .where(eq(resources.status, "available"))
        .then((r) => r[0]?.value ?? 0)
        .catch(() => 0),
      db
        .select({
          id: vacancies.id,
          title: vacancies.title,
          company: vacancies.company,
          type: vacancies.type,
          deadline: vacancies.deadline,
        })
        .from(vacancies)
        .where(eq(vacancies.status, "published"))
        .orderBy(desc(vacancies.createdAt))
        .limit(3)
        .catch(() => []),
      db
        .select({
          id: events.id,
          title: events.title,
          university: events.university,
          ticketPriceLkr: events.ticketPriceLkr,
          seatLimit: events.seatLimit,
          seatsSold: events.seatsSold,
          startsAt: events.startsAt,
        })
        .from(events)
        .where(and(eq(events.status, "published"), gte(events.startsAt, now)))
        .orderBy(asc(events.startsAt))
        .limit(2)
        .catch(() => []),
    ]);

  return (
    <LandingExperience
      isAuthenticated={Boolean(session?.user?.id)}
      liveStats={{
        publishedEvents,
        publishedVacancies,
        availableGear,
      }}
      topVacancies={topVacancies.map((v) => ({
        id: v.id,
        title: v.title,
        company: v.company,
        type: v.type,
        deadline: v.deadline ? String(v.deadline) : null,
      }))}
      topEvents={topEvents.map((e) => ({
        id: e.id,
        title: e.title,
        university: e.university,
        ticketPriceLkr: e.ticketPriceLkr,
        seatsLeft: Math.max(0, e.seatLimit - e.seatsSold),
      }))}
    />
  );
}
