"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { FormError } from "@unidesk/ui/FormError";
import {
  addProjectExpenseAction,
  addProjectTaskAction,
  createProjectAction,
  joinProjectByCodeAction,
  updateProjectTaskStatusAction,
} from "@/lib/projects/actions";

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  university: string;
  status: string;
  joinCode: string;
  budgetLkr: number;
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
}

const TASK_STATUS_LABELS: Record<string, string> = {
  todo: "To do",
  in_progress: "In progress",
  review: "Review",
  done: "Done",
};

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
  const [selectedId, setSelectedId] = useState<string>(initialProjects[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budgetLkr, setBudgetLkr] = useState("25000");
  const [joinCode, setJoinCode] = useState("");

  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState<"high" | "med" | "low">("med");
  const [assigneeName, setAssigneeName] = useState("");

  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseCategory, setExpenseCategory] =
    useState<(typeof EXPENSE_CATEGORIES)[number]>("Components");
  const [expenseAmount, setExpenseAmount] = useState("");

  const active =
    initialProjects.find((p) => p.id === selectedId) ?? initialProjects[0] ?? null;

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createProjectAction({
      title,
      description,
      budgetLkr: Number(budgetLkr) || 0,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setTitle("");
    setDescription("");
    setSelectedId(res.projectId);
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
    setSelectedId(res.projectId);
    router.refresh();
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

  const totalSpent = active
    ? active.expenses.reduce((sum, item) => sum + item.amountLkr, 0)
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[var(--text)]">
          Group Projects
        </h1>
        <p className="mt-1 text-[15px] text-[var(--text-muted)]">
          Manage tasks, invite teammates or mentors by code, and track project budgets.
        </p>
      </div>

      <FormError message={error} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <form onSubmit={handleCreate} className="space-y-3">
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              Create project
            </h2>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Project title (e.g. Autonomous Rover)"
              required
              className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description"
              className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="number"
                min={0}
                value={budgetLkr}
                onChange={(e) => setBudgetLkr(e.target.value)}
                placeholder="Budget (LKR)"
                aria-label="Budget in LKR"
                className="min-h-[44px] w-44 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 font-mono text-[15px] text-[var(--text)]"
              />
              <Button type="submit" loading={busy}>
                Create Project
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <form onSubmit={handleJoin} className="space-y-3">
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              Join with code
            </h2>
            <p className="text-[14px] text-[var(--text-muted)]">
              Enter an 8-character project code shared by a teammate.
            </p>
            <div className="flex flex-wrap gap-3">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. A1B2C3D4"
                required
                className="min-h-[44px] flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 font-mono text-[15px] uppercase text-[var(--text)]"
              />
              <Button type="submit" variant="secondary" loading={busy}>
                Join Project
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {initialProjects.length === 0 ? (
        <Card>
          <p className="text-[15px] text-[var(--text-muted)]">
            No projects yet. Create your first project or join one with a code.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {initialProjects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`min-h-[44px] rounded-[8px] border px-4 text-[14px] font-medium ${
                  active?.id === p.id
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>

          {active && (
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
                  </div>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-mono text-[13px] text-[var(--accent)]">
                    Code: {active.joinCode}
                  </span>
                </div>

                <form onSubmit={handleAddTask} className="grid gap-2 sm:grid-cols-[1fr_110px_130px_auto]">
                  <input
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="New task title"
                    required
                    className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
                  />
                  <select
                    value={taskPriority}
                    onChange={(e) =>
                      setTaskPriority(e.target.value as "high" | "med" | "low")
                    }
                    className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-2 text-[14px] text-[var(--text)]"
                  >
                    <option value="high">High</option>
                    <option value="med">Medium</option>
                    <option value="low">Low</option>
                  </select>
                  <input
                    value={assigneeName}
                    onChange={(e) => setAssigneeName(e.target.value)}
                    placeholder="Assignee"
                    className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
                  />
                  <Button type="submit" loading={busy}>
                    Add
                  </Button>
                </form>

                <div className="space-y-2">
                  {active.tasks.length === 0 ? (
                    <p className="text-[14px] text-[var(--text-muted)]">No tasks yet.</p>
                  ) : (
                    active.tasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2"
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
                          onChange={(e) =>
                            handleTaskStatus(
                              task.id,
                              e.target.value as "todo" | "in_progress" | "review" | "done",
                            )
                          }
                          aria-label={`Status for ${task.title}`}
                          className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--text)]"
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

                <form onSubmit={handleAddExpense} className="space-y-2">
                  <input
                    value={expenseTitle}
                    onChange={(e) => setExpenseTitle(e.target.value)}
                    placeholder="Expense item"
                    required
                    className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={expenseCategory}
                      onChange={(e) =>
                        setExpenseCategory(
                          e.target.value as (typeof EXPENSE_CATEGORIES)[number],
                        )
                      }
                      className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-2 text-[14px] text-[var(--text)]"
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
                      className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 font-mono text-[14px] text-[var(--text)]"
                    />
                  </div>
                  <Button type="submit" variant="secondary" loading={busy}>
                    Log Expense
                  </Button>
                </form>

                <div className="space-y-2">
                  {active.expenses.map((ex) => (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[14px]"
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
        </div>
      )}
    </div>
  );
}
