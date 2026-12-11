"use client";

import { useSearchParams } from "next/navigation";
import { ComingSoon } from "@/components/ui/ComingSoon";

const SECTION_DETAILS: Record<
  string,
  { title: string; description: string }
> = {
  projects: {
    title: "Projects",
    description:
      "Plan university group projects, milestones, and budgets in one shared workspace. Launching after Career Hub v1.",
  },
  events: {
    title: "Uni Events",
    description:
      "Discover campus workshops, hackathons, and club events across Sri Lankan universities. Launching after Career Hub v1.",
  },
  resources: {
    title: "Resources",
    description:
      "Borrow lab components and share lecture notes or past papers with fellow students. Launching after Career Hub v1.",
  },
  news: {
    title: "Uni News",
    description:
      "Follow university announcements, faculty circulars, and student articles in one feed. Launching after Career Hub v1.",
  },
  gpa: {
    title: "GPA Tracker",
    description:
      "Calculate semester SGPA and cumulative GPA across module credits. Launching after Career Hub v1.",
  },
  play: {
    title: "Play",
    description:
      "Take a quick break between study sessions with campus chess and student challenges. Launching after Career Hub v1.",
  },
  studio: {
    title: "Studio",
    description:
      "Scan handwritten notes to clean PDFs and prep study packs. Launching after Career Hub v1.",
  },
};

export default function AppComingSoonPage() {
  const searchParams = useSearchParams();
  const section = searchParams.get("section") ?? "projects";
  const detail = SECTION_DETAILS[section] ?? {
    title: "Coming soon",
    description:
      "This section is planned for an upcoming UniDesk release. The first launch focuses on Career Hub internships, graduate vacancies, and application tracking.",
  };

  return (
    <div className="py-4 sm:py-8">
      <ComingSoon
        title={detail.title}
        description={detail.description}
        backHref="/dashboard"
        backLabel="Back to Dashboard"
      />
    </div>
  );
}
