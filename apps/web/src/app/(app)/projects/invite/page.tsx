import Link from "next/link";
import { Card } from "@unidesk/ui/Card";
import { acceptProjectInviteAction } from "@/lib/projects/actions";

export const dynamic = "force-dynamic";

export default async function ProjectInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  const result = token
    ? await acceptProjectInviteAction(token)
    : { ok: false as const, error: "Missing invite token." };

  return (
    <div className="mx-auto max-w-lg py-10">
      <Card className="space-y-4">
        <h1 className="text-[24px] font-semibold text-[var(--text)]">
          {result.ok ? "Project Invite Accepted" : "Invite Unavailable"}
        </h1>
        <p className="text-[15px] text-[var(--text-muted)]">
          {result.ok
            ? `You joined the project as a ${result.role} (read-only access by default).`
            : result.error}
        </p>
        <Link
          href="/projects"
          className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent-fill)] px-4 text-[14px] font-semibold text-[var(--on-accent-fill)] no-underline"
        >
          Open Projects
        </Link>
      </Card>
    </div>
  );
}
