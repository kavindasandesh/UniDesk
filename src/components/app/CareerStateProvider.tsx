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
  APPLICATION_STATUSES,
  type ApplicationStatus,
} from "@/lib/mock/vacancies";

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

export interface TrackedApplication {
  vacancyId: string;
  status: ApplicationStatus;
  updatedAt: string;
}

interface CareerStateContextValue {
  savedIds: readonly string[];
  trackedApplications: Record<string, TrackedApplication>;
  isSaved: (vacancyId: string) => boolean;
  toggleSave: (vacancyId: string) => void;
  getApplicationStatus: (vacancyId: string) => ApplicationStatus | null;
  trackApplication: (vacancyId: string, status?: ApplicationStatus) => void;
  untrackApplication: (vacancyId: string) => void;
  summaryCounts: Record<ApplicationStatus, number>;
  savedCount: number;
  trackedCount: number;
  profileSetup: StudentProfileSetup;
  saveProfileSetup: (next: Omit<StudentProfileSetup, "completed">) => void;
  reopenProfileSetup: () => void;
}

const CareerStateContext = createContext<CareerStateContextValue | null>(null);

const INITIAL_SAVED_IDS: readonly string[] = [
  "vac-wso2-swe-intern",
  "vac-mas-ie-training",
];

const INITIAL_TRACKED: Record<string, TrackedApplication> = {
  "vac-wso2-swe-intern": {
    vacancyId: "vac-wso2-swe-intern",
    status: "Applied",
    updatedAt: "2026-12-08",
  },
  "vac-mas-ie-training": {
    vacancyId: "vac-mas-ie-training",
    status: "Saved",
    updatedAt: "2026-12-09",
  },
  "vac-lseg-grad-tech": {
    vacancyId: "vac-lseg-grad-tech",
    status: "Interview",
    updatedAt: "2026-12-10",
  },
};

export function CareerStateProvider({ children }: { children: ReactNode }) {
  const [savedIds, setSavedIds] = useState<string[]>([...INITIAL_SAVED_IDS]);
  const [trackedApplications, setTrackedApplications] =
    useState<Record<string, TrackedApplication>>(INITIAL_TRACKED);
  const [profileSetup, setProfileSetup] = useState<StudentProfileSetup>({
    role: "A student",
    university: "",
    country: "Sri Lanka",
    faculty: "",
    academicYear: "",
    completed: false,
  });

  const saveProfileSetup = useCallback(
    (next: Omit<StudentProfileSetup, "completed">) => {
      setProfileSetup({ ...next, completed: true });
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

  const toggleSave = useCallback((vacancyId: string) => {
    setSavedIds((prev) =>
      prev.includes(vacancyId)
        ? prev.filter((id) => id !== vacancyId)
        : [...prev, vacancyId],
    );
  }, []);

  const getApplicationStatus = useCallback(
    (vacancyId: string) => trackedApplications[vacancyId]?.status ?? null,
    [trackedApplications],
  );

  const trackApplication = useCallback(
    (vacancyId: string, status: ApplicationStatus = "Applied") => {
      const today = new Date().toISOString().slice(0, 10);
      setTrackedApplications((prev) => ({
        ...prev,
        [vacancyId]: {
          vacancyId,
          status,
          updatedAt: today,
        },
      }));
    },
    [],
  );

  const untrackApplication = useCallback((vacancyId: string) => {
    setTrackedApplications((prev) => {
      const next = { ...prev };
      delete next[vacancyId];
      return next;
    });
  }, []);

  const summaryCounts = useMemo(() => {
    const counts: Record<ApplicationStatus, number> = {
      Saved: 0,
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    };
    for (const status of APPLICATION_STATUSES) {
      counts[status] = 0;
    }
    for (const app of Object.values(trackedApplications)) {
      counts[app.status] += 1;
    }
    return counts;
  }, [trackedApplications]);

  const value = useMemo<CareerStateContextValue>(
    () => ({
      savedIds,
      trackedApplications,
      isSaved,
      toggleSave,
      getApplicationStatus,
      trackApplication,
      untrackApplication,
      summaryCounts,
      savedCount: savedIds.length,
      trackedCount: Object.keys(trackedApplications).length,
      profileSetup,
      saveProfileSetup,
      reopenProfileSetup,
    }),
    [
      savedIds,
      trackedApplications,
      isSaved,
      toggleSave,
      getApplicationStatus,
      trackApplication,
      untrackApplication,
      summaryCounts,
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
