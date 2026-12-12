"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { r2Presigner } from "@/lib/storage/r2";
import { createDrizzleVacancyRepo } from "@/lib/vacancies/drizzle-repo";
import {
  createVacancyWithService,
  getPublicVacancyWithService,
  listAdminVacanciesWithService,
  listPublicVacanciesWithService,
  requestLogoUploadWithService,
  setVacancyStatusWithService,
  updateVacancyWithService,
  type DbVacancyRecord,
  type ServiceResult,
  type VacancyActor,
  type VacancyListResult,
} from "@/lib/vacancies/service";
import type {
  LogoUploadRequestInput,
  VacancyFilterInput,
  VacancyInput,
  VacancyStatus,
} from "@unidesk/validation/vacancies";
import type { PresignedUploadResult } from "@/lib/storage/r2";

async function getSessionActor(): Promise<VacancyActor | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }
  return {
    id: session.user.id,
    role:
      session.user.role === "admin" || session.user.role === "super_admin"
        ? session.user.role
        : "student",
  };
}

export async function listVacancies(
  filters: VacancyFilterInput = {},
): Promise<VacancyListResult> {
  return listPublicVacanciesWithService(filters, createDrizzleVacancyRepo());
}

export async function getVacancy(id: string): Promise<DbVacancyRecord | null> {
  return getPublicVacancyWithService(id, createDrizzleVacancyRepo());
}

export async function listAdminVacancies(): Promise<
  ServiceResult<DbVacancyRecord[]>
> {
  const actor = await getSessionActor();
  return listAdminVacanciesWithService(actor, createDrizzleVacancyRepo());
}

export async function createAdminVacancy(
  input: VacancyInput,
): Promise<ServiceResult<DbVacancyRecord>> {
  const actor = await getSessionActor();
  const result = await createVacancyWithService(
    actor,
    input,
    createDrizzleVacancyRepo(),
  );
  if (result.ok) {
    revalidatePath("/admin/vacancies");
  }
  return result;
}

export async function updateAdminVacancy(
  id: string,
  input: VacancyInput,
): Promise<ServiceResult<DbVacancyRecord>> {
  const actor = await getSessionActor();
  const result = await updateVacancyWithService(
    actor,
    id,
    input,
    createDrizzleVacancyRepo(),
  );
  if (result.ok) {
    revalidatePath("/admin/vacancies");
    revalidatePath(`/career-hub/${id}`);
  }
  return result;
}

export async function changeAdminVacancyStatus(
  id: string,
  status: VacancyStatus,
): Promise<ServiceResult<DbVacancyRecord>> {
  const actor = await getSessionActor();
  const result = await setVacancyStatusWithService(
    actor,
    id,
    status,
    createDrizzleVacancyRepo(),
  );
  if (result.ok) {
    revalidatePath("/admin/vacancies");
    revalidatePath("/career-hub");
    revalidatePath(`/career-hub/${id}`);
  }
  return result;
}

export async function createLogoUploadUrl(
  input: LogoUploadRequestInput,
): Promise<ServiceResult<PresignedUploadResult>> {
  const actor = await getSessionActor();
  return requestLogoUploadWithService(actor, input, r2Presigner);
}
