"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  deleteApplication,
  saveVacancy,
  trackApplication as trackApplicationAction,
  unsaveVacancy,
  updateApplicationStatus,
  updateNote,
} from "@/lib/api/applications";
import { saveMyProfileSetup } from "@/lib/api/profile";
import type { DbApplicationRecord } from "@/lib/applications/service";
import type { DbVacancyRecord } from "@/lib/vacancies/service";
import {
  APPLICATION_STATUS_VALUES,
  type ApplicationStatusValue,
} from "@unidesk/validation/applications";

export type UserIdentityRole =
  | "A student"
  | "A lecturer"
  | "A mentor or alumni";

export interface StudentProfileSetup {
  role: UserIdentityRole;
  university: string;
  country: string;
  faculty: string;
  academicYear: string;
  completed: boolean;
}

export type ApplicationStatus = ApplicationStatusValue;

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatusValue, string> =
  {
    saved: "Saved",
    applied: "Applied",
    interview: "Interview",
    offer: "Offer",
    rejected: "Rejected",
  };

interface CareerStateContextValue {
  vacancies: readonly DbVacancyRecord[];
  savedIds: readonly string[];
  applications: readonly DbApplicationRecord[];
  isSaved: (vacancyId: string) => boolean;
  toggleSave: (vacancyId: string) => Promise<void>;
  getApplicationForVacancy: (
    vacancyId: string,
  ) => DbApplicationRecord | undefined;
  trackVacancyApplication: (
    vacancyId: string,
    status?: ApplicationStatusValue,
  ) => Promise<void>;
  addExternalApplication: (input: {
    externalTitle: string;
    externalCompany: string;
    externalUrl?: string;
    status: ApplicationStatusValue;
    deadline?: string;
    note?: string;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  changeApplicationStatus: (
    applicationId: string,
    status: ApplicationStatusValue,
  ) => Promise<void>;
  saveApplicationNote: (applicationId: string, note: string) => Promise<void>;
  removeApplication: (applicationId: string) => Promise<void>;
  summaryCounts: Record<ApplicationStatusValue, number>;
  savedCount: number;
  trackedCount: number;
  studentName: string;
  studentId: string;
  userRole: string;
  profileSetup: StudentProfileSetup;
  saveProfileSetup: (
    next: Omit<StudentProfileSetup, "completed">,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  reopenProfileSetup: () => void;
}

const CareerStateContext = createContext<CareerStateContextValue | null>(null);

export function CareerStateProvider({
  children,
  initialVacancies = [],
  initialSavedIds = [],
  initialApplications = [],
  initialProfileSetup,
  studentName = "Student",
  studentId = "",
  userRole = "student",
}: {
  children: ReactNode;
  initialVacancies?: DbVacancyRecord[];
  initialSavedIds?: string[];
  initialApplications?: DbApplicationRecord[];
  initialProfileSetup?: StudentProfileSetup;
  studentName?: string;
  studentId?: string;
  userRole?: string;
}) {
  const [vacancies] = useState<DbVacancyRecord[]>(initialVacancies);
  const [savedIds, setSavedIds] = useState<string[]>(initialSavedIds);
  const [applications, setApplications] =
    useState<DbApplicationRecord[]>(initialApplications);
  const [profileSetup, setProfileSetup] = useState<StudentProfileSetup>(
    initialProfileSetup ?? {
      role: "A student",
      university: "",
      country: "Sri Lanka",
      faculty: "",
      academicYear: "",
      completed: false,
    },
  );

  const saveProfileSetup = useCallback(
    async (
      next: Omit<StudentProfileSetup, "completed">,
    ): Promise<{ ok: true } | { ok: false; error: string }> => {
      const res = await saveMyProfileSetup(next);
      if (!res.ok) {
        return res;
      }
      setProfileSetup({ ...next, completed: true });
      return { ok: true };
    },
    [],
  );

  const reopenProfileSetup = useCallback(() => {
    setProfileSetup((prev) => ({ ...prev, completed: false }));
  }, []);

  const isSaved = useCallback(
    (vacancyId: string) => savedIds.includes(vacancyId),
    [savedIds],
  );

  const toggleSave = useCallback(
    async (vacancyId: string) => {
      const currentlySaved = savedIds.includes(vacancyId);
      setSavedIds((prev) =>
        currentlySaved
          ? prev.filter((id) => id !== vacancyId)
          : [...prev, vacancyId],
      );

      if (currentlySaved) {
        await unsaveVacancy(vacancyId);
      } else {
        await saveVacancy(vacancyId);
      }
    },
    [savedIds],
  );

  const getApplicationForVacancy = useCallback(
    (vacancyId: string) =>
      applications.find((app) => app.vacancyId === vacancyId),
    [applications],
  );

  const trackVacancyApplication = useCallback(
    async (vacancyId: string, status: ApplicationStatusValue = "applied") => {
      const existing = applications.find((app) => app.vacancyId === vacancyId);
      if (existing) {
        const res = await updateApplicationStatus(existing.id, status);
        if (res.ok) {
          setApplications((prev) =>
            prev.map((a) => (a.id === existing.id ? res.data : a)),
          );
        }
        return;
      }

      const res = await trackApplicationAction({
        vacancyId,
        status,
      });
      if (res.ok) {
        const vacancy = vacancies.find((v) => v.id === vacancyId);
        setApplications((prev) => [
          {
            ...res.data,
            vacancyTitle: vacancy?.title ?? null,
            vacancyCompany: vacancy?.company ?? null,
            vacancyDeadline: vacancy?.deadline ?? null,
          },
          ...prev,
        ]);
      }
    },
    [applications, vacancies],
  );

  const addExternalApplication = useCallback(
    async (input: {
      externalTitle: string;
      externalCompany: string;
      externalUrl?: string;
      status: ApplicationStatusValue;
      deadline?: string;
      note?: string;
    }): Promise<{ ok: true } | { ok: false; error: string }> => {
      const res = await trackApplicationAction(input);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      setApplications((prev) => [res.data, ...prev]);
      return { ok: true };
    },
    [],
  );

  const changeApplicationStatus = useCallback(
    async (applicationId: string, status: ApplicationStatusValue) => {
      setApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId ? { ...app, status } : app,
        ),
      );
      const res = await updateApplicationStatus(applicationId, status);
      if (res.ok) {
        setApplications((prev) =>
          prev.map((app) =>
            app.id === applicationId
              ? {
                  ...app,
                  ...res.data,
                  vacancyTitle: app.vacancyTitle,
                  vacancyCompany: app.vacancyCompany,
                  vacancyDeadline: app.vacancyDeadline,
                }
              : app,
          ),
        );
      }
    },
    [],
  );

  const saveApplicationNote = useCallback(
    async (applicationId: string, note: string) => {
      const res = await updateNote(applicationId, note);
      if (res.ok) {
        setApplications((prev) =>
          prev.map((app) =>
            app.id === applicationId ? { ...app, note: res.data.note } : app,
          ),
        );
      }
    },
    [],
  );

  const removeApplication = useCallback(async (applicationId: string) => {
    setApplications((prev) => prev.filter((app) => app.id !== applicationId));
    await deleteApplication(applicationId);
  }, []);

  const summaryCounts = useMemo(() => {
    const counts: Record<ApplicationStatusValue, number> = {
      saved: 0,
      applied: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
    };
    for (const status of APPLICATION_STATUS_VALUES) {
      counts[status] = 0;
    }
    for (const app of applications) {
      counts[app.status] += 1;
    }
    return counts;
  }, [applications]);

  const value = useMemo<CareerStateContextValue>(
    () => ({
      vacancies,
      savedIds,
      applications,
      isSaved,
      toggleSave,
      getApplicationForVacancy,
      trackVacancyApplication,
      addExternalApplication,
      changeApplicationStatus,
      saveApplicationNote,
      removeApplication,
      summaryCounts,
      savedCount: savedIds.length,
      trackedCount: applications.length,
      studentName,
      studentId,
      userRole,
      profileSetup,
      saveProfileSetup,
      reopenProfileSetup,
    }),
    [
      vacancies,
      savedIds,
      applications,
      isSaved,
      toggleSave,
      getApplicationForVacancy,
      trackVacancyApplication,
      addExternalApplication,
      changeApplicationStatus,
      saveApplicationNote,
      removeApplication,
      summaryCounts,
      studentName,
      studentId,
      userRole,
      profileSetup,
      saveProfileSetup,
      reopenProfileSetup,
    ],
  );

  return (
    <CareerStateContext.Provider value={value}>
      {children}
    </CareerStateContext.Provider>
  );
}

export function useCareerState(): CareerStateContextValue {
  const ctx = useContext(CareerStateContext);
  if (!ctx) {
    throw new Error("useCareerState must be used inside CareerStateProvider");
  }
  return ctx;
}
