import { eq } from "drizzle-orm";
import { db } from "@unidesk/db";
import { adminCredentials } from "@unidesk/db/schema";
import { AccountForm } from "@/components/AccountForm";
import { getAdminSession } from "@/lib/session";

export default async function AccountPage() {
  const session = await getAdminSession();
  if (!session) return null;
  const [credential] = await db
    .select()
    .from(adminCredentials)
    .where(eq(adminCredentials.userId, session.userId))
    .limit(1);

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">Security</p>
          <h1>Account</h1>
        </div>
      </header>
      <AccountForm recoveryCodesCount={credential?.recoveryCodesHashed?.length ?? 0} />
    </section>
  );
}
