"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { submitStudentReportAction } from "@/lib/reports/actions";

export type ReportTargetType =
  | "resource"
  | "listing"
  | "article"
  | "post"
  | "event"
  | "vacancy";

export type SoonFeatureKey = "ai" | "tools" | "mock" | "community";

const SOON_FEATURES: Record<
  SoonFeatureKey,
  { title: string; description: string }
> = {
  mock: {
    title: "AI Mock Interviews",
    description:
      "Practise with an AI interviewer that asks follow-up questions for your field and scores every answer.",
  },
  ai: {
    title: "Uni AI",
    description:
      "Ask about your modules, summarise lecture notes and plan revision with an assistant built for Sri Lankan degrees.",
  },
  tools: {
    title: "Essential Tools Pack",
    description:
      "Unit converter, citation maker, timetable builder, word counter and other everyday tools in one place.",
  },
  community: {
    title: "Campus Community Live Rooms",
    description:
      "Join cross-university study groups, campus polls, and faculty channels across Sri Lanka.",
  },
};

const REPORT_REASONS = [
  "Inappropriate content",
  "Copyright violation",
  "Spam or misleading",
  "Suspected fraud or scam",
  "Wrong category or broken link",
  "Other",
] as const;

interface ToastItem {
  id: string;
  message: string;
  kind: "info" | "error";
}

interface ReportModalState {
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
  triggerEl: HTMLElement | null;
}

interface WorkspaceUxContextValue {
  toast: (message: string, kind?: "info" | "error") => void;
  copyToClipboard: (text: string, label?: string) => Promise<void>;
  openReportModal: (input: {
    targetType: ReportTargetType;
    targetId: string;
    targetTitle: string;
  }) => void;
  openCreateModal: () => void;
  openSoonModal: (key: SoonFeatureKey) => void;
  isOnWaitlist: (key: SoonFeatureKey) => boolean;
  toggleWaitlist: (key: SoonFeatureKey) => void;
}

const WorkspaceUxContext = createContext<WorkspaceUxContextValue | null>(null);

const WAITLIST_STORAGE_KEY = "unidesk_waitlist_v1";

export function useWorkspaceUx(): WorkspaceUxContextValue {
  const ctx = useContext(WorkspaceUxContext);
  if (!ctx) {
    return {
      toast: () => {},
      copyToClipboard: async (text) => {
        await navigator.clipboard?.writeText(text).catch(() => {});
      },
      openReportModal: () => {},
      openCreateModal: () => {},
      openSoonModal: () => {},
      isOnWaitlist: () => false,
      toggleWaitlist: () => {},
    };
  }
  return ctx;
}

export function WorkspaceUxProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [reportModal, setReportModal] = useState<ReportModalState | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const createTriggerRef = useRef<HTMLElement | null>(null);

  const [soonKey, setSoonKey] = useState<SoonFeatureKey | null>(null);
  const soonTriggerRef = useRef<HTMLElement | null>(null);
  const [waitlist, setWaitlist] = useState<SoonFeatureKey[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(WAITLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SoonFeatureKey[]) : [];
    } catch {
      return [];
    }
  });

  const [copyFallbackText, setCopyFallbackText] = useState<string | null>(null);

  const toast = useCallback((message: string, kind: "info" | "error" = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    window.setTimeout(
      () => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      },
      kind === "error" ? 4800 : 2800,
    );
  }, []);

  const copyToClipboard = useCallback(
    async (text: string, label = "Copied to clipboard") => {
      try {
        await navigator.clipboard.writeText(text);
        toast(label, "info");
      } catch {
        setCopyFallbackText(text);
      }
    },
    [toast],
  );

  const openReportModal = useCallback(
    (input: {
      targetType: ReportTargetType;
      targetId: string;
      targetTitle: string;
    }) => {
      const triggerEl =
        typeof document !== "undefined"
          ? (document.activeElement as HTMLElement | null)
          : null;
      setReportReason(REPORT_REASONS[0]);
      setReportDetails("");
      setReportModal({ ...input, triggerEl });
    },
    [],
  );

  const closeReportModal = useCallback(() => {
    setReportModal((prev) => {
      prev?.triggerEl?.focus?.();
      return null;
    });
  }, []);

  const openCreateModal = useCallback(() => {
    createTriggerRef.current =
      typeof document !== "undefined"
        ? (document.activeElement as HTMLElement | null)
        : null;
    setCreateOpen(true);
  }, []);

  const closeCreateModal = useCallback(() => {
    setCreateOpen(false);
    createTriggerRef.current?.focus?.();
  }, []);

  const openSoonModal = useCallback((key: SoonFeatureKey) => {
    soonTriggerRef.current =
      typeof document !== "undefined"
        ? (document.activeElement as HTMLElement | null)
        : null;
    setSoonKey(key);
  }, []);

  const closeSoonModal = useCallback(() => {
    setSoonKey(null);
    soonTriggerRef.current?.focus?.();
  }, []);

  const isOnWaitlist = useCallback(
    (key: SoonFeatureKey) => waitlist.includes(key),
    [waitlist],
  );

  const toggleWaitlist = useCallback(
    (key: SoonFeatureKey) => {
      setWaitlist((prev) => {
        const exists = prev.includes(key);
        const next = exists ? prev.filter((k) => k !== key) : [...prev, key];
        try {
          window.localStorage.setItem(WAITLIST_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        toast(
          exists
            ? "Removed from the waitlist."
            : `You're on the list. We'll notify you when ${SOON_FEATURES[key].title} launches.`,
        );
        return next;
      });
    },
    [toast],
  );

  useEffect(() => {
    if (!reportModal && !createOpen && !soonKey && !copyFallbackText) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (copyFallbackText) setCopyFallbackText(null);
        else if (reportModal) closeReportModal();
        else if (createOpen) closeCreateModal();
        else if (soonKey) closeSoonModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    reportModal,
    createOpen,
    soonKey,
    copyFallbackText,
    closeReportModal,
    closeCreateModal,
    closeSoonModal,
  ]);

  const handleSubmitReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reportModal) return;
    setReportBusy(true);
    try {
      const res = await submitStudentReportAction({
        targetType: reportModal.targetType,
        targetId: reportModal.targetId,
        reason: reportReason,
        details: reportDetails,
      });
      if (!res.ok) {
        toast(res.error, "error");
        return;
      }
      toast("Thanks. The report was sent to administrators.");
      closeReportModal();
    } catch {
      toast("Unable to send report right now.", "error");
    } finally {
      setReportBusy(false);
    }
  };

  const CREATE_ITEMS = [
    {
      id: "project",
      title: "New project",
      desc: "Plan tasks, budget, timeline and mentors with your team",
      href: "/projects?new=1",
    },
    {
      id: "app",
      title: "Track an application",
      desc: "Add an internship you applied for on LinkedIn or a company site",
      href: "/career-hub?track=1",
    },
    {
      id: "lend",
      title: "List or lend an item",
      desc: "Lab gear, Arduino/ESP32 boards, components or calculators",
      href: "/resources?tab=components&new=1",
    },
    {
      id: "resource",
      title: "Share a study resource",
      desc: "Lecture notes, past papers, tutorials and slides",
      href: "/resources?tab=digital&new=1",
    },
    {
      id: "event",
      title: "Create an event",
      desc: "Workshops, hackathons, talks and club events",
      href: "/events?new=1",
    },
    {
      id: "link",
      title: "Save a study link",
      desc: "Bookmark YouTube lectures, papers, courses and websites",
      href: "/links?new=1",
    },
  ] as const;

  const value = useMemo<WorkspaceUxContextValue>(
    () => ({
      toast,
      copyToClipboard,
      openReportModal,
      openCreateModal,
      openSoonModal,
      isOnWaitlist,
      toggleWaitlist,
    }),
    [
      toast,
      copyToClipboard,
      openReportModal,
      openCreateModal,
      openSoonModal,
      isOnWaitlist,
      toggleWaitlist,
    ],
  );

  return (
    <WorkspaceUxContext.Provider value={value}>
      {children}

      {/* Create New Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-new-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeCreateModal();
          }}
        >
          <div className="w-full max-w-lg rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="create-new-dialog-title"
                className="text-[20px] font-extrabold text-[var(--text)]"
              >
                Create New
              </h2>
              <button
                type="button"
                aria-label="Close create dialog"
                onClick={closeCreateModal}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {CREATE_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  autoFocus={idx === 0}
                  onClick={() => {
                    closeCreateModal();
                    router.push(item.href);
                  }}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[16px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-4 py-3 text-left transition-colors hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                >
                  <div>
                    <p className="text-[15px] font-bold text-[var(--text)]">
                      {item.title}
                    </p>
                    <p className="text-[13px] text-[var(--text-muted)]">
                      {item.desc}
                    </p>
                  </div>
                  <span aria-hidden="true" className="font-bold text-[var(--accent-text)]">
                    →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeReportModal();
          }}
        >
          <div className="w-full max-w-md rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="report-dialog-title"
                  className="text-[20px] font-extrabold text-[var(--text)]"
                >
                  Report this {reportModal.targetType}
                </h2>
                <p className="mt-1 text-[14px] text-[var(--text-muted)]">
                  Reports go to platform administrators regarding &ldquo;
                  {reportModal.targetTitle}&rdquo;.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close report dialog"
                onClick={closeReportModal}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="report-reason"
                  className="block text-[14px] font-bold text-[var(--text)]"
                >
                  Reason
                </label>
                <select
                  id="report-reason"
                  autoFocus
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[16px] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="report-details"
                  className="block text-[14px] font-bold text-[var(--text)]"
                >
                  Details (optional)
                </label>
                <textarea
                  id="report-details"
                  maxLength={600}
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Tell administrators what is wrong..."
                  className="mt-1.5 w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3 text-[16px] text-[var(--text)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                />
              </div>

              <div className="flex justify-end gap-3">
                <Button type="button" variant="secondary" onClick={closeReportModal}>
                  Cancel
                </Button>
                <Button type="submit" disabled={reportBusy}>
                  {reportBusy ? "Sending..." : "Send Report"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Coming Soon Waitlist Modal */}
      {soonKey && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="soon-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeSoonModal();
          }}
        >
          <div className="w-full max-w-md rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-bg)] px-3 py-0.5 font-mono text-[12px] font-bold text-[var(--accent-text)]">
                  Coming soon
                </span>
                <h2
                  id="soon-dialog-title"
                  className="mt-2 text-[20px] font-extrabold text-[var(--text)]"
                >
                  {SOON_FEATURES[soonKey].title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close coming soon dialog"
                onClick={closeSoonModal}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <p className="mt-3 text-[16px] text-[var(--text)]">
              {SOON_FEATURES[soonKey].description}
            </p>
            <p className="mt-2 text-[14px] text-[var(--text-muted)]">
              Join the waitlist to receive a notification on UniDesk when it launches.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <Button type="button" variant="secondary" onClick={closeSoonModal}>
                Close
              </Button>
              <Button
                type="button"
                autoFocus
                onClick={() => {
                  toggleWaitlist(soonKey);
                  closeSoonModal();
                }}
              >
                {isOnWaitlist(soonKey) ? "On Waitlist · Leave" : "Notify Me"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Copy Fallback Modal */}
      {copyFallbackText !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="copy-fallback-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2
                id="copy-fallback-title"
                className="text-[18px] font-extrabold text-[var(--text)]"
              >
                Copy This Text
              </h2>
              <button
                type="button"
                aria-label="Close copy dialog"
                onClick={() => setCopyFallbackText(null)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--mint-bg)]"
              >
                ✕
              </button>
            </div>
            <textarea
              readOnly
              rows={4}
              value={copyFallbackText}
              onFocus={(e) => e.currentTarget.select()}
              autoFocus
              className="mt-3 w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3 font-mono text-[14px] text-[var(--text)]"
            />
            <p className="mt-2 text-[13px] text-[var(--text-muted)]">
              Clipboard access was blocked. Select the text above and copy it.
            </p>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 left-1/2 z-50 flex w-[min(92vw,440px)] -translate-x-1/2 flex-col items-center gap-2 lg:bottom-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className={`pointer-events-auto rounded-full border-[1.5px] px-5 py-2.5 text-[14px] font-bold shadow-xl ${
              t.kind === "error"
                ? "border-[var(--danger)] bg-[var(--danger-bg)] text-[var(--danger-text)]"
                : "border-[var(--edge)] bg-[var(--surface)] text-[var(--text)]"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </WorkspaceUxContext.Provider>
  );
}
