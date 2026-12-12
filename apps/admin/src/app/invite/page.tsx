import { and, eq, gt, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { db } from "@unidesk/db";
import { adminInvites } from "@unidesk/db/schema";
import { InviteAcceptanceForm } from "@/components/InviteAcceptanceForm";
import { sha256 } from "@/lib/crypto";

const tokenSchema = z.string().min(32).max(128).regex(/^[A-Za-z0-9_-]+$/);

export default async function AdminInvitePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const parsedToken = tokenSchema.safeParse(params.token);
  if (!parsedToken.success) notFound();

  const [invite] = await db
    .select({
      email: adminInvites.email,
      role: adminInvites.role,
    })
    .from(adminInvites)
    .where(
      and(
        eq(adminInvites.tokenHash, sha256(parsedToken.data)),
        isNull(adminInvites.usedAt),
        gt(adminInvites.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!invite) notFound();

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
      }}
    >
      <InviteAcceptanceForm
        token={parsedToken.data}
        email={invite.email}
        role={invite.role}
      />
    </main>
  );
}
