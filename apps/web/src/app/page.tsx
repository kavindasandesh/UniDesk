import type { Metadata } from "next";
import { count, eq } from "drizzle-orm";
import { db } from "@unidesk/db";
import { events, vacancies } from "@unidesk/db/schema";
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
  const [publishedEvents, publishedVacancies] = await Promise.all([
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
  ]);

  return (
    <LandingExperience
      liveStats={{
        publishedEvents,
        publishedVacancies,
      }}
    />
  );
}
