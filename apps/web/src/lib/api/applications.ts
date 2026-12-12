"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { createDrizzleApplicationRepo } from "@/lib/applications/drizzle-repo";
import {
  deleteApplicationWithService,
  listApplicationsWithService,
  listSavedVacancyIdsWithService,
  saveVacancyWithService,
  trackApplicationWithService,
  unsaveVacancyWithService,
  updateApplicationStatusWithService,
  updateNoteWithService,
  type ApplicationServiceResult,
  type DbApplicationRecord,
  type StudentActor,
} from "@/lib/applications/service";
import type {
  ApplicationStatusValue,
  TrackApplicationInput,
} from "@unidesk/validation/applications";

async function getSessionStudent(): Promise<StudentActor | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }
  return { id: session.user.id };
}

export async function listMySavedVacancyIds(): Promise<
  ApplicationServiceResult<string[]>
> {
  const actor = await getSessionStudent();
  return listSavedVacancyIdsWithService(actor, createDrizzleApplicationRepo());
}

export async function listMyApplications(): Promise<
  ApplicationServiceResult<DbApplicationRecord[]>
> {
  const actor = await getSessionStudent();
  return listApplicationsWithService(actor, createDrizzleApplicationRepo());
}

export async function saveVacancy(
  vacancyId: string,
): Promise<ApplicationServiceResult<{ vacancyId: string }>> {
  const actor = await getSessionStudent();
  const res = await saveVacancyWithService(
    actor,
    vacancyId,
    createDrizzleApplicationRepo(),
  );
  if (res.ok) {
    revalidatePath("/dashboard");
    revalidatePath("/career-hub");
    revalidatePath(`/career-hub/${vacancyId}`);
  }
  return res;
}

export async function unsaveVacancy(
  vacancyId: string,
): Promise<ApplicationServiceResult<{ vacancyId: string }>> {
  const actor = await getSessionStudent();
  const res = await unsaveVacancyWithService(
    actor,
    vacancyId,
    createDrizzleApplicationRepo(),
  );
  if (res.ok) {
    revalidatePath("/dashboard");
    revalidatePath("/career-hub");
    revalidatePath(`/career-hub/${vacancyId}`);
  }
  return res;
}

export async function trackApplication(
  input: TrackApplicationInput,
): Promise<ApplicationServiceResult<DbApplicationRecord>> {
  const actor = await getSessionStudent();
  const res = await trackApplicationWithService(
    actor,
    input,
    createDrizzleApplicationRepo(),
  );
  if (res.ok) {
    revalidatePath("/dashboard");
    revalidatePath("/career-hub");
    if (input.vacancyId) {
      revalidatePath(`/career-hub/${input.vacancyId}`);
    }
  }
  return res;
}

export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatusValue,
): Promise<ApplicationServiceResult<DbApplicationRecord>> {
  const actor = await getSessionStudent();
  const res = await updateApplicationStatusWithService(
    actor,
    applicationId,
    status,
    createDrizzleApplicationRepo(),
  );
  if (res.ok) {
    revalidatePath("/dashboard");
    revalidatePath("/career-hub");
  }
  return res;
}

export async function updateNote(
  applicationId: string,
  note: string,
): Promise<ApplicationServiceResult<DbApplicationRecord>> {
  const actor = await getSessionStudent();
  const res = await updateNoteWithService(
    actor,
    applicationId,
    note,
    createDrizzleApplicationRepo(),
  );
  if (res.ok) {
    revalidatePath("/career-hub");
  }
  return res;
}

export async function deleteApplication(
  applicationId: string,
): Promise<ApplicationServiceResult<{ applicationId: string }>> {
  const actor = await getSessionStudent();
  const res = await deleteApplicationWithService(
    actor,
    applicationId,
    createDrizzleApplicationRepo(),
  );
  if (res.ok) {
    revalidatePath("/dashboard");
    revalidatePath("/career-hub");
  }
  return res;
}
