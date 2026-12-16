import { Suspense, type ReactNode } from "react";
import { auth } from "@/auth";
import { isDevAuthBypassEnabled } from "@/lib/env/testing-flags";
import { AppShell } from "@/components/app/AppShell";
import { CareerStateProvider } from "@/components/app/CareerStateProvider";
import {
  listMyApplications,
  listMySavedVacancyIds,
} from "@/lib/api/applications";
import {
  getMyProfileSetup,
  type PersistedProfileSetup,
} from "@/lib/api/profile";
import { listVacancies } from "@/lib/api/vacancies";
import type { DbApplicationRecord } from "@/lib/applications/service";
import type { DbVacancyRecord } from "@/lib/vacancies/service";

export const dynamic = "force-dynamic";

export default async function AppGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth();
  const devBypassAuth = isDevAuthBypassEnabled();
  const studentName =
    session?.user?.name || (devBypassAuth ? "Dev Student" : "Student");
  const studentId =
    session?.user?.universityId || (devBypassAuth ? "EN121385" : "");

  let initialVacancies: DbVacancyRecord[] = [];
  let initialSavedIds: string[] = [];
  let initialApplications: DbApplicationRecord[] = [];
  let initialProfileSetup: PersistedProfileSetup | undefined;

  if (process.env.DATABASE_URL) {
    try {
      const [vacRes, savedRes, appsRes, profileRes] = await Promise.all([
        listVacancies({ limit: 50 }),
        listMySavedVacancyIds(),
        listMyApplications(),
        getMyProfileSetup(),
      ]);
      initialVacancies = vacRes.items;
      initialSavedIds = savedRes.ok ? savedRes.data : [];
      initialApplications = appsRes.ok ? appsRes.data : [];
      initialProfileSetup = profileRes;
    } catch {
      // Keep empty initial state if DB is unreachable during build/CI
    }
  }

  return (
    <CareerStateProvider
      initialVacancies={initialVacancies}
      initialSavedIds={initialSavedIds}
      initialApplications={initialApplications}
      initialProfileSetup={initialProfileSetup}
    >
      <Suspense fallback={<div className="min-h-screen bg-[var(--bg)]" />}>
        <AppShell studentName={studentName} studentId={studentId}>
          {children}
        </AppShell>
      </Suspense>
    </CareerStateProvider>
  );
}
