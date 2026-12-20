"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { PageHeroBanner } from "@/components/app/PageHeroBanner";
import { FormError } from "@unidesk/ui/FormError";
import {
  addMilestoneAction,
  addProjectExpenseAction,
  addProjectTaskAction,
  createProjectAction,
  createProjectInviteAction,
  deleteProjectAction,
  joinProjectByCodeAction,
  regenerateJoinCodeAction,
  sendProjectMessageAction,
  setMemberAccessAction,
  updateMilestoneAction,
  updateProjectAction,
  updateProjectStatusAction,
  updateProjectTaskStatusAction,
} from "@/lib/projects/actions";
import { isMilestoneOverdue } from "@/lib/projects/service";
import { useWorkspaceUx } from "@/components/app/WorkspaceUxProvider";
import { CURRENCIES, formatMoney, timeAgo } from "@/lib/ux/format";

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  university: string;
  status: string;
  joinCode: string;
  joinCodeExpiresAt: Date | string;
  budgetLkr: number;
  currency?: string;
  course?: string;
  color?: string;
  startDate?: Date | string | null;
  dueDate?: Date | string | null;
  myCanEdit: boolean;
  isOwner: boolean;
  tasks: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
    assigneeName: string;
  }>;
  expenses: Array<{
    id: string;
    title: string;
    category: string;
    amountLkr: number;
  }>;
  milestones: Array<{
    id: string;
    title: string;
    dueDate: Date | string | null;
    completedAt: Date | string | null;
  }>;
  members: Array<{
    userId: string;
    role: string;
    canEdit: boolean;
    fullName: string | null;
  }>;
  activityLogs: Array<{
    id: string;
    action: string;
    detail: string;
    createdAt: Date | string;
    actorName: string | null;
  }>;
  messages?: Array<{
    id: string;
    authorId: string;
    body: string;
    createdAt: Date | string;
    authorName: string | null;
  }>;
}

const TASK_STATUS_LABELS: Record<string, string> = {
  todo: "To do",
  in_progress: "In progress",
  review: "Review",
  done: "Done",
};

const PROJECT_COLORS = [
  "#818CF8",
  "#34D399",
  "#2DD4BF",
  "#60A5FA",
  "#FB7185",
  "#F59E0B",
] as const;

const EXPENSE_CATEGORIES = [
  "Components",
  "Materials",
  "Printing",
  "Transport",
  "Software",
  "Lab fees",
  "Food",
  "Other",
] as const;

export function ProjectsWorkspace({
  initialProjects,
}: {
  initialProjects: ProjectItem[];
}) {
  const router = useRouter();
  const { copyToClipboard, toast } = useWorkspaceUx();
  const [selectedId, setSelectedId] = useState<string>(initialProjects[0]?.id ?? "");
  const [activeTab, setActiveTab] = useState<
    "all" | "overview" | "tasks" | "budget" | "timeline" | "team" | "chat"
  >("all");
  const [chatDraft, setChatDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [projectModalMode, setProjectModalMode] = useState<"create" | "edit" | null>(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("new") === "1" ? "create" : null;
  });
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [projectStatus, setProjectStatus] = useState<
    "planning" | "in_progress" | "at_risk" | "completed"
  >("planning");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState(todayIso);
  const [dueDate, setDueDate] = useState("");
  const [currency, setCurrency] = useState("LKR");
  const [budgetLkr, setBudgetLkr] = useState("");
  const [color, setColor] = useState<string>(PROJECT_COLORS[0]);
  const [joinCode, setJoinCode] = useState("");

  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState<"high" | "med" | "low">("med");
  const [assigneeName, setAssigneeName] = useState("");

  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseCategory, setExpenseCategory] =
    useState<(typeof EXPENSE_CATEGORIES)[number]>("Components");
  const [expenseAmount, setExpenseAmount] = useState("");

  const [msTitle, setMsTitle] = useState("");
  const [msDue, setMsDue] = useState("");

  const [inviteIdentifier, setInviteIdentifier] = useState("");
  const [inviteRole, setInviteRole] = useState<"mentor" | "lecturer">("mentor");

  const active =
    initialProjects.find((p) => p.id === selectedId) ?? initialProjects[0] ?? null;

  useEffect(() => {
    if (!projectModalMode && !joinModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setProjectModalMode(null);
        setJoinModalOpen(false);
        setConfirmDeleteProject(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [projectModalMode, joinModalOpen]);

  const openCreateProjectModal = () => {
    setError(null);
    setConfirmDeleteProject(false);
    setTitle("");
    setCourse("");
    setProjectStatus("planning");
    setDescription("");
    setStartDate(new Date().toISOString().slice(0, 10));
    setDueDate("");
    setCurrency("LKR");
    setBudgetLkr("");
    setColor(PROJECT_COLORS[0]);
    setProjectModalMode("create");
  };

  const openEditProjectModal = () => {
    if (!active) return;
    setError(null);
    setConfirmDeleteProject(false);
    setTitle(active.title);
    setCourse(active.course ?? "");
    setProjectStatus(
      (active.status as "planning" | "in_progress" | "at_risk" | "completed") || "planning",
    );
    setDescription(active.description ?? "");
    setStartDate(
      active.startDate ? new Date(active.startDate).toISOString().slice(0, 10) : todayIso,
    );
    setDueDate(active.dueDate ? new Date(active.dueDate).toISOString().slice(0, 10) : "");
    setCurrency(active.currency ?? "LKR");
    setBudgetLkr(active.budgetLkr > 0 ? String(active.budgetLkr) : "");
    setColor(active.color ?? PROJECT_COLORS[0]);
    setProjectModalMode("edit");
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Give your project a name.");
      return;
    }
    if (dueDate && startDate && dueDate < startDate) {
      setError("The deadline is before the start date.");
      return;
    }
    setBusy(true);
    setError(null);

    if (projectModalMode === "edit" && active) {
      const res = await updateProjectAction({
        projectId: active.id,
        title,
        course,
        status: projectStatus,
        description,
        startDate,
        dueDate,
        currency,
        budgetLkr: Number(budgetLkr) || 0,
        color,
      });
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setProjectModalMode(null);
      toast("Project saved", "info");
      router.refresh();
      return;
    }

    const res = await createProjectAction({
      title,
      course,
      status: projectStatus,
      description,
      startDate,
      dueDate,
      currency,
      budgetLkr: Number(budgetLkr) || 0,
      color,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setProjectModalMode(null);
    setSelectedId(res.projectId);
    setActiveTab("all");
    toast("Project created. Invite your team with the code.", "info");
    router.refresh();
  };

  const handleDeleteProject = async () => {
    if (!active) return;
    setBusy(true);
    setError(null);
    const res = await deleteProjectAction(active.id);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setProjectModalMode(null);
    setConfirmDeleteProject(false);
    setSelectedId("");
    toast("Project deleted", "info");
    router.refresh();
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await joinProjectByCodeAction({ joinCode });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setJoinCode("");
    setJoinModalOpen(false);
    setSelectedId(res.projectId);
    toast("Joined project!", "info");
    router.refresh();
  };

  const handleRegenerateCode = async () => {
    if (!active) return;
    setBusy(true);
    setError(null);
    const res = await regenerateJoinCodeAction(active.id);
    setBusy(false);
    if (!res.ok) setError(res.error);
    else router.refresh();
  };

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setBusy(true);
    setError(null);
    const res = await addProjectTaskAction({
      projectId: active.id,
      title: taskTitle,
      priority: taskPriority,
      assigneeName,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setTaskTitle("");
    setAssigneeName("");
    router.refresh();
  };

  const handleTaskStatus = async (
    taskId: string,
    status: "todo" | "in_progress" | "review" | "done",
  ) => {
    setError(null);
    const res = await updateProjectTaskStatusAction({ taskId, status });
    if (!res.ok) setError(res.error);
    else router.refresh();
  };

  const handleAddExpense = async (e: FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setBusy(true);
    setError(null);
    const res = await addProjectExpenseAction({
      projectId: active.id,
      title: expenseTitle,
      category: expenseCategory,
      amountLkr: Number(expenseAmount) || 0,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setExpenseTitle("");
    setExpenseAmount("");
    router.refresh();
  };

  const handleAddMilestone = async (e: FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setBusy(true);
    setError(null);
    const res = await addMilestoneAction({
      projectId: active.id,
      title: msTitle,
      dueDate: msDue,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsTitle("");
    setMsDue("");
    router.refresh();
  };

  const handleToggleMilestone = async (milestoneId: string, completed: boolean) => {
    setError(null);
    const res = await updateMilestoneAction({ milestoneId, completed });
    if (!res.ok) setError(res.error);
    else router.refresh();
  };

  const handleEditMilestoneDue = async (milestoneId: string, dueDate: string) => {
    setError(null);
    const res = await updateMilestoneAction({ milestoneId, dueDate: dueDate || null });
    if (!res.ok) setError(res.error);
    else router.refresh();
  };

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setBusy(true);
    setError(null);
    setInviteLink(null);
    const res = await createProjectInviteAction({
      projectId: active.id,
      identifier: inviteIdentifier,
      role: inviteRole,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setInviteIdentifier("");
    setInviteLink(`${window.location.origin}/projects/invite?token=${res.rawToken}`);
    router.refresh();
  };

  const handleToggleAccess = async (userId: string, canEdit: boolean) => {
    if (!active) return;
    setError(null);
    const res = await setMemberAccessAction({
      projectId: active.id,
      userId,
      canEdit,
    });
    if (!res.ok) setError(res.error);
    else router.refresh();
  };

  const totalSpent = active
    ? active.expenses.reduce((sum, item) => sum + item.amountLkr, 0)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeroBanner
        image="/images/library.jpg"
        kicker="Team workspace · Kanban · budgets · mentors"
        titlePrefix="Project"
        titleBold="Manager"
        subtitle="Plan group and final-year projects together: tasks, budget, timeline and a mentor, in one place."
        actions={
          <>
            <button
              type="button"
              onClick={() => setJoinModalOpen(true)}
              className="inline-flex h-[46px] items-center rounded-full border border-white/30 bg-white/15 px-5 text-[13.5px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25"
            >
              Join with code
            </button>
            <button
              type="button"
              onClick={openCreateProjectModal}
              className="inline-flex h-[46px] items-center rounded-full bg-[var(--accent-fill)] px-5 text-[13.5px] font-bold text-[var(--on-accent-fill)] transition-[filter] hover:brightness-95"
            >
              + New project
            </button>
          </>
        }
      />

      <FormError message={error} />

      {initialProjects.length === 0 ? (
        <Card className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <h2 className="text-[20px] font-semibold text-[var(--text)]">
              Start your first project
            </h2>
            <p className="max-w-[60ch] text-[15px] text-[var(--text-muted)]">
              Create a project and share the code or link with your group. Add a mentor, split
              the tasks, track spending and keep the deadline in view.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="button" onClick={openCreateProjectModal}>
                + New project
              </Button>
              <Button type="button" variant="secondary" onClick={() => setJoinModalOpen(true)}>
                I have a code
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {initialProjects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`min-h-[44px] rounded-full border-[1.5px] px-4 text-[14px] font-bold transition-colors ${
                  active?.id === p.id
                    ? "border-[var(--edge)] bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                    : "border-[var(--edge)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--mint-bg)]"
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>

          {active && (
            <div className="space-y-6">
              {/* 6-Tab Project Navigation + Status & Invite Utilities */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-3">
                <div role="tablist" aria-label="Project sections" className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ["all", "All"],
                      ["overview", "Overview"],
                      ["tasks", "Tasks"],
                      ["budget", "Budget"],
                      ["timeline", "Timeline"],
                      ["team", "Team & Mentors"],
                      ["chat", `Discussion (${active.messages?.length ?? 0})`],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === key}
                      onClick={() => setActiveTab(key)}
                      className={`min-h-[44px] rounded-full px-4 text-[14px] font-bold transition-colors ${
                        activeTab === key
                          ? "border border-[var(--edge)] bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                          : "bg-[var(--surface-2)] text-[var(--text-muted)] hover:bg-[var(--mint-bg)] hover:text-[var(--text)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {active.myCanEdit && (
                    <select
                      aria-label="Project status"
                      value={active.status}
                      onChange={async (e) => {
                        const res = await updateProjectStatusAction({
                          projectId: active.id,
                          status: e.target.value as
                            | "planning"
                            | "in_progress"
                            | "at_risk"
                            | "completed",
                        });
                        if (!res.ok) setError(res.error);
                        else {
                          toast("Project status updated.");
                          router.refresh();
                        }
                      }}
                      className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[13px] text-[var(--text)]"
                    >
                      <option value="planning">Planning</option>
                      <option value="in_progress">In progress</option>
                      <option value="at_risk">At risk</option>
                      <option value="completed">Completed</option>
                    </select>
                  )}

                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const msg = `Join our project "${active.title}" on UniDesk.\nEnter code: ${active.joinCode} under Projects → Join with code.`;
                      void copyToClipboard(msg, "WhatsApp-ready invite message copied.");
                    }}
                  >
                    Copy Invite
                  </Button>

                  {active.isOwner && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={openEditProjectModal}
                    >
                      Settings
                    </Button>
                  )}
                  {active.expenses.length > 0 && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
                        const csv = [
                          "Item,Category,Amount (LKR)",
                          ...active.expenses.map((ex) =>
                            [ex.title, ex.category, ex.amountLkr].map(q).join(","),
                          ),
                        ].join("\n");
                        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `${active.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-expenses.csv`;
                        a.click();
                        setTimeout(() => URL.revokeObjectURL(url), 4000);
                      }}
                    >
                      Export CSV
                    </Button>
                  )}
                </div>
              </div>

              {(activeTab === "all" || activeTab === "overview" || activeTab === "tasks" || activeTab === "budget") && (
              <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[20px] font-semibold text-[var(--text)]">
                        {active.title}
                      </h2>
                      {active.description && (
                        <p className="mt-1 text-[14px] text-[var(--text-muted)]">
                          {active.description}
                        </p>
                      )}
                      {!active.myCanEdit && (
                        <p className="mt-1 text-[13px] text-[var(--warning)]">
                          Read-only access (mentor/lecturer default)
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-mono text-[13px] text-[var(--accent)]">
                        Code: {active.joinCode} (exp{" "}
                        {new Date(active.joinCodeExpiresAt).toLocaleDateString()})
                      </span>
                      {active.isOwner && (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={handleRegenerateCode}
                        >
                          Regenerate Code
                        </Button>
                      )}
                    </div>
                  </div>

                  {active.myCanEdit && (
                    <form
                      onSubmit={handleAddTask}
                      className="grid gap-2 sm:grid-cols-[1fr_110px_130px_auto]"
                    >
                      <input
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        placeholder="New task title"
                        required
                        className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
                      />
                      <select
                        aria-label="Task priority"
                        value={taskPriority}
                        onChange={(e) =>
                          setTaskPriority(e.target.value as "high" | "med" | "low")
                        }
                        className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-2 text-[14px] text-[var(--text)]"
                      >
                        <option value="high">High</option>
                        <option value="med">Medium</option>
                        <option value="low">Low</option>
                      </select>
                      <input
                        value={assigneeName}
                        onChange={(e) => setAssigneeName(e.target.value)}
                        placeholder="Assignee"
                        className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
                      />
                      <Button type="submit" loading={busy}>
                        Add
                      </Button>
                    </form>
                  )}

                  <div className="space-y-2">
                    {active.tasks.length === 0 ? (
                      <p className="text-[14px] text-[var(--text-muted)]">No tasks yet.</p>
                    ) : (
                      active.tasks.map((task) => (
                        <div
                          key={task.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-2"
                        >
                          <div>
                            <div className="text-[14px] font-medium text-[var(--text)]">
                              {task.title}
                            </div>
                            <div className="font-mono text-[12px] text-[var(--text-muted)]">
                              {task.priority.toUpperCase()}
                              {task.assigneeName ? ` · ${task.assigneeName}` : ""}
                            </div>
                          </div>
                          <select
                            value={task.status}
                            disabled={!active.myCanEdit}
                            onChange={(e) =>
                              handleTaskStatus(
                                task.id,
                                e.target.value as "todo" | "in_progress" | "review" | "done",
                              )
                            }
                            aria-label={`Status for ${task.title}`}
                            className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--text)] disabled:opacity-60"
                          >
                            {Object.entries(TASK_STATUS_LABELS).map(([k, label]) => (
                              <option key={k} value={k}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))
                    )}
                  </div>
                </Card>

                <Card className="space-y-4">
                  <div>
                    <h3 className="text-[18px] font-semibold text-[var(--text)]">
                      Budget &amp; Expenses
                    </h3>
                    <p className="mt-1 font-mono text-[14px] text-[var(--text-muted)]">
                      Spent LKR {totalSpent.toLocaleString()} / LKR{" "}
                      {active.budgetLkr.toLocaleString()}
                    </p>
                  </div>

                  {active.myCanEdit && (
                    <form onSubmit={handleAddExpense} className="space-y-2">
                      <input
                        value={expenseTitle}
                        onChange={(e) => setExpenseTitle(e.target.value)}
                        placeholder="Expense item"
                        required
                        className="min-h-[44px] w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          aria-label="Expense category"
                          value={expenseCategory}
                          onChange={(e) =>
                            setExpenseCategory(
                              e.target.value as (typeof EXPENSE_CATEGORIES)[number],
                            )
                          }
                          className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-2 text-[14px] text-[var(--text)]"
                        >
                          {EXPENSE_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          value={expenseAmount}
                          onChange={(e) => setExpenseAmount(e.target.value)}
                          placeholder="LKR"
                          required
                          className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 font-mono text-[14px] text-[var(--text)]"
                        />
                      </div>
                      <Button type="submit" variant="secondary" loading={busy}>
                        Log Expense
                      </Button>
                    </form>
                  )}

                  <div className="space-y-2">
                    {active.expenses.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-2 text-[14px]"
                      >
                        <div>
                          <div className="text-[var(--text)]">{ex.title}</div>
                          <div className="text-[12px] text-[var(--text-muted)]">
                            {ex.category}
                          </div>
                        </div>
                        <span className="font-mono text-[var(--text)]">
                          LKR {ex.amountLkr.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
              )}

              {(activeTab === "all" || activeTab === "timeline" || activeTab === "team") && (
              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="space-y-4">
                  <h3 className="text-[18px] font-semibold text-[var(--text)]">
                    Milestones &amp; Timeline
                  </h3>

                  {active.myCanEdit && (
                    <form
                      onSubmit={handleAddMilestone}
                      className="grid gap-2 sm:grid-cols-[1fr_160px_auto]"
                    >
                      <input
                        value={msTitle}
                        onChange={(e) => setMsTitle(e.target.value)}
                        placeholder="Milestone title"
                        required
                        className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
                      />
                      <input
                        type="date"
                        value={msDue}
                        onChange={(e) => setMsDue(e.target.value)}
                        aria-label="Milestone due date"
                        className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 font-mono text-[13px] text-[var(--text)]"
                      />
                      <Button type="submit" loading={busy}>
                        Add
                      </Button>
                    </form>
                  )}

                  <div className="space-y-2">
                    {active.milestones.length === 0 ? (
                      <p className="text-[14px] text-[var(--text-muted)]">
                        No milestones yet.
                      </p>
                    ) : (
                      active.milestones.map((ms) => {
                        const overdue = isMilestoneOverdue(ms.dueDate, ms.completedAt);
                        const dueVal = ms.dueDate
                          ? new Date(ms.dueDate).toISOString().slice(0, 10)
                          : "";
                        return (
                          <div
                            key={ms.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-2"
                          >
                            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-[14px] text-[var(--text)]">
                              <input
                                type="checkbox"
                                checked={Boolean(ms.completedAt)}
                                disabled={!active.myCanEdit}
                                onChange={(e) =>
                                  handleToggleMilestone(ms.id, e.target.checked)
                                }
                                className="h-4 w-4 accent-[var(--accent)]"
                              />
                              <span className={ms.completedAt ? "line-through opacity-70" : ""}>
                                {ms.title}
                              </span>
                              {overdue && (
                                <span className="rounded-full border border-[var(--danger)] px-2 py-0.5 text-[12px] text-[var(--danger-text)]">
                                  Overdue
                                </span>
                              )}
                            </label>
                            <input
                              type="date"
                              value={dueVal}
                              disabled={!active.myCanEdit}
                              onChange={(e) =>
                                handleEditMilestoneDue(ms.id, e.target.value)
                              }
                              aria-label={`Due date for ${ms.title}`}
                              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-2 font-mono text-[13px] text-[var(--text)] disabled:opacity-60"
                            />
                          </div>
                        );
                      })
                    )}
                  </div>
                </Card>

                <Card className="space-y-4">
                  <h3 className="text-[18px] font-semibold text-[var(--text)]">
                    Team, Mentor &amp; Lecturer Invites
                  </h3>

                  {active.isOwner && (
                    <form onSubmit={handleInvite} className="space-y-2">
                      <div className="grid gap-2 sm:grid-cols-[1fr_130px_auto]">
                        <input
                          value={inviteIdentifier}
                          onChange={(e) => setInviteIdentifier(e.target.value)}
                          placeholder="University ID or email"
                          required
                          className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
                        />
                        <select
                          aria-label="Invite role"
                          value={inviteRole}
                          onChange={(e) =>
                            setInviteRole(e.target.value as "mentor" | "lecturer")
                          }
                          className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-2 text-[14px] text-[var(--text)]"
                        >
                          <option value="mentor">Mentor</option>
                          <option value="lecturer">Lecturer</option>
                        </select>
                        <Button type="submit" loading={busy}>
                          Invite
                        </Button>
                      </div>
                      {inviteLink && (
                        <div className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-2.5 font-mono text-[12px] text-[var(--accent)] break-all">
                          Single-use 7-day link: {inviteLink}
                        </div>
                      )}
                    </form>
                  )}

                  <div className="space-y-2">
                    {active.members.map((m) => (
                      <div
                        key={m.userId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-2 text-[14px]"
                      >
                        <div>
                          <span className="font-medium text-[var(--text)]">
                            {m.fullName ?? m.userId}
                          </span>{" "}
                          <span className="font-mono text-[12px] uppercase text-[var(--text-muted)]">
                            ({m.role})
                          </span>
                        </div>
                        {active.isOwner && m.role !== "owner" && (
                          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-[13px] text-[var(--text-muted)]">
                            <input
                              type="checkbox"
                              checked={m.canEdit}
                              onChange={(e) =>
                                handleToggleAccess(m.userId, e.target.checked)
                              }
                              className="h-4 w-4 accent-[var(--accent)]"
                            />
                            <span>Can edit</span>
                          </label>
                        )}
                      </div>
                    ))}
                  </div>

                  {active.activityLogs.length > 0 && (
                    <div className="space-y-1.5 border-t border-[var(--border)] pt-3">
                      <h4 className="text-[14px] font-semibold text-[var(--text)]">
                        Activity Log
                      </h4>
                      {active.activityLogs.slice(0, 8).map((l) => (
                        <div
                          key={l.id}
                          className="font-mono text-[12px] text-[var(--text-muted)]"
                        >
                          {l.actorName ?? "User"} · {l.action}: {l.detail}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
              )}

              {(activeTab === "all" || activeTab === "chat") && (
                <Card className="space-y-4 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[18px] font-semibold text-[var(--text)]">
                      Team &amp; Mentor Discussion
                    </h3>
                    <span className="font-mono text-[12px] text-[var(--text-muted)]">
                      {active.messages?.length ?? 0} messages
                    </span>
                  </div>

                  <div className="max-h-72 space-y-2 overflow-y-auto rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--bg)] p-3">
                    {(active.messages ?? []).length === 0 ? (
                      <p className="py-4 text-center text-[14px] text-[var(--text-muted)]">
                        Start the conversation. Team members and mentors can discuss progress here.
                      </p>
                    ) : (
                      (active.messages ?? []).map((msg) => (
                        <div
                          key={msg.id}
                          className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--text-muted)]">
                            <span className="font-semibold text-[var(--text)]">
                              {msg.authorName ?? "Member"}
                            </span>
                            <span className="font-mono">{timeAgo(msg.createdAt)}</span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-[14px] text-[var(--text)]">
                            {msg.body}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const body = chatDraft.trim();
                      if (!body) return;
                      setBusy(true);
                      setError(null);
                      const res = await sendProjectMessageAction({
                        projectId: active.id,
                        body,
                      });
                      setBusy(false);
                      if (!res.ok) {
                        setError(res.error);
                        return;
                      }
                      setChatDraft("");
                      router.refresh();
                    }}
                    className="flex flex-wrap gap-2"
                  >
                    <input
                      type="text"
                      maxLength={600}
                      value={chatDraft}
                      onChange={(e) => setChatDraft(e.target.value)}
                      placeholder="Message the team or leave mentor feedback…"
                      aria-label="Project discussion message"
                      className="min-h-[44px] flex-1 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
                    />
                    <Button type="submit" loading={busy}>
                      Send
                    </Button>
                  </form>
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      {projectModalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setProjectModalMode(null);
          }}
        >
          <div className="w-full max-w-xl rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-3">
              <h2
                id="project-modal-title"
                className="text-[20px] font-extrabold text-[var(--text)]"
              >
                {projectModalMode === "create" ? "New project" : "Project settings"}
              </h2>
              <button
                type="button"
                onClick={() => setProjectModalMode(null)}
                aria-label="Close project modal"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--mint-bg)]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="mt-4 space-y-4">
              <div className="space-y-1">
                <label htmlFor="pf-name" className="block text-[14px] font-medium text-[var(--text)]">
                  Project name
                </label>
                <input
                  id="pf-name"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                  placeholder="e.g. Autonomous line-follower robot"
                  required
                  className="min-h-[44px] w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="pf-course" className="block text-[14px] font-medium text-[var(--text)]">
                    Module or course
                  </label>
                  <input
                    id="pf-course"
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    maxLength={80}
                    placeholder="e.g. ME4090 Design project"
                    className="min-h-[44px] w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pf-status" className="block text-[14px] font-medium text-[var(--text)]">
                    Status
                  </label>
                  <select
                    id="pf-status"
                    value={projectStatus}
                    onChange={(e) =>
                      setProjectStatus(
                        e.target.value as "planning" | "in_progress" | "at_risk" | "completed",
                      )
                    }
                    className="min-h-[44px] w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
                  >
                    <option value="planning">Planning</option>
                    <option value="in_progress">In progress</option>
                    <option value="at_risk">At risk</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="pf-desc" className="block text-[14px] font-medium text-[var(--text)]">
                  What&apos;s it about?
                </label>
                <textarea
                  id="pf-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  className="w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3 text-[15px] text-[var(--text)]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label htmlFor="pf-start" className="block text-[14px] font-medium text-[var(--text)]">
                    Start
                  </label>
                  <input
                    id="pf-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 font-mono text-[14px] text-[var(--text)]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pf-due" className="block text-[14px] font-medium text-[var(--text)]">
                    Deadline
                  </label>
                  <input
                    id="pf-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 font-mono text-[14px] text-[var(--text)]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pf-budget" className="block text-[14px] font-medium text-[var(--text)]">
                    Budget ({formatMoney(Number(budgetLkr) || 0, currency)})
                  </label>
                  <div className="flex gap-1.5">
                    <select
                      aria-label="Currency"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="min-h-[44px] w-24 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-2 font-mono text-[13px] text-[var(--text)]"
                    >
                      {CURRENCIES.map(([code]) => (
                        <option key={code} value={code}>
                          {code}
                        </option>
                      ))}
                    </select>
                    <input
                      id="pf-budget"
                      type="number"
                      min={0}
                      step={100}
                      value={budgetLkr}
                      onChange={(e) => setBudgetLkr(e.target.value)}
                      aria-label="Budget amount"
                      className="min-h-[44px] min-w-0 flex-1 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 font-mono text-[14px] text-[var(--text)]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-[14px] font-medium text-[var(--text)]">Colour</span>
                <div className="flex flex-wrap gap-2">
                  {PROJECT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-label={`Colour ${c}`}
                      aria-pressed={color === c}
                      className={`h-11 w-11 rounded-full border-2 transition-transform ${
                        color === c
                          ? "scale-105 border-[var(--accent)] ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]"
                          : "border-[var(--border)]"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] pt-4">
                {projectModalMode === "edit" && (
                  <div className="mr-auto flex items-center gap-2">
                    {!confirmDeleteProject ? (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setConfirmDeleteProject(true)}
                        className="text-[var(--danger-text)]"
                      >
                        Delete project
                      </Button>
                    ) : (
                      <>
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={handleDeleteProject}
                          className="border border-[var(--danger)] bg-[var(--danger)] text-[var(--text)]"
                        >
                          Confirm delete
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => setConfirmDeleteProject(false)}
                        >
                          Keep
                        </Button>
                      </>
                    )}
                  </div>
                )}

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setProjectModalMode(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={busy}>
                  {projectModalMode === "create" ? "✓ Create project" : "Save"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {joinModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setJoinModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-3">
              <h2
                id="join-modal-title"
                className="text-[20px] font-extrabold text-[var(--text)]"
              >
                Join a project
              </h2>
              <button
                type="button"
                onClick={() => setJoinModalOpen(false)}
                aria-label="Close join modal"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--mint-bg)]"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleJoin} className="mt-4 space-y-4">
              <p className="text-[14px] text-[var(--text-muted)]">
                Enter the project code your team or student shared with you (valid for 30 days).
              </p>
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. A1B2C3D4"
                required
                aria-label="Project code"
                className="min-h-[44px] w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-center font-mono text-[16px] uppercase tracking-widest text-[var(--text)]"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setJoinModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={busy}>
                  Find project
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
