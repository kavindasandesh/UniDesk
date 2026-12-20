"use client";

import { useMemo, useState } from "react";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import {
  calculateGpa,
  calculateRequiredAverage,
  formatGpa,
  getClassification,
  getDefaultScaleForCountryAndUniversity,
  GPA_SCALES,
  type GpaScaleId,
  type GpaSemester,
} from "@/lib/gpa/calculator";
import { useCareerState } from "@/components/app/CareerStateProvider";

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

const INITIAL_SEMESTERS: GpaSemester[] = [
  {
    id: "sem-1",
    name: "Semester 1",
    courses: [
      { id: "c-1", name: "Engineering Mathematics I", credits: 3, grade: "A-", pct: "78", include: true },
      { id: "c-2", name: "Programming Fundamentals", credits: 3, grade: "A", pct: "84", include: true },
      { id: "c-3", name: "Engineering Drawing", credits: 2, grade: "B+", pct: "67", include: true },
      { id: "c-4", name: "Physics for Engineers", credits: 3, grade: "B", pct: "62", include: true },
    ],
  },
];

export default function GpaPage() {
  const { profileSetup } = useCareerState();
  const [scaleId, setScaleId] = useState<GpaScaleId>(() =>
    getDefaultScaleForCountryAndUniversity(
      profileSetup.country,
      profileSetup.university,
    ),
  );
  const [semesters, setSemesters] = useState<GpaSemester[]>(INITIAL_SEMESTERS);
  const [isExample, setIsExample] = useState(true);
  const [target, setTarget] = useState("");
  const [remainingCredits, setRemainingCredits] = useState("");

  const summary = useMemo(
    () => calculateGpa(scaleId, semesters),
    [scaleId, semesters],
  );
  const scale = summary.scale;

  const standingText = getClassification(summary.gpa, scale);
  const progressPct =
    summary.gpa === null ? 0 : Math.min(100, Math.max(0, (summary.gpa / scale.max) * 100));

  const targetResult = useMemo(() => {
    const t = Number(target);
    const r = Number(remainingCredits);
    if (!target.trim() || !remainingCredits.trim() || Number.isNaN(t) || Number.isNaN(r) || r <= 0) {
      return null;
    }
    return calculateRequiredAverage(summary, t, r);
  }, [summary, target, remainingCredits]);

  const clearExample = () => {
    setIsExample(false);
    setSemesters([
      {
        id: uid("sem"),
        name: "Semester 1",
        courses: [{ id: uid("c"), name: "", credits: 3, grade: "", pct: "", include: true }],
      },
    ]);
  };

  const addSemester = () => {
    setIsExample(false);
    setSemesters((prev) => [
      ...prev,
      {
        id: uid("sem"),
        name: `Semester ${prev.length + 1}`,
        courses: [{ id: uid("c"), name: "", credits: 3, grade: "", pct: "", include: true }],
      },
    ]);
  };

  const removeSemester = (semId: string) => {
    setIsExample(false);
    setSemesters((prev) => {
      const next = prev.filter((s) => s.id !== semId);
      return next.length
        ? next
        : [
            {
              id: uid("sem"),
              name: "Semester 1",
              courses: [{ id: uid("c"), name: "", credits: 3, grade: "", pct: "", include: true }],
            },
          ];
    });
  };

  const updateSemesterName = (semId: string, name: string) => {
    setIsExample(false);
    setSemesters((prev) => prev.map((s) => (s.id === semId ? { ...s, name } : s)));
  };

  const addCourse = (semId: string) => {
    setIsExample(false);
    setSemesters((prev) =>
      prev.map((s) =>
        s.id === semId
          ? {
              ...s,
              courses: [
                ...s.courses,
                {
                  id: uid("c"),
                  name: "",
                  credits: s.courses[s.courses.length - 1]?.credits ?? 3,
                  grade: "",
                  pct: "",
                  include: true,
                },
              ],
            }
          : s,
      ),
    );
  };

  const updateCourse = (
    semId: string,
    courseId: string,
    patch: Partial<GpaSemester["courses"][number]>,
  ) => {
    setIsExample(false);
    setSemesters((prev) =>
      prev.map((s) =>
        s.id === semId
          ? {
              ...s,
              courses: s.courses.map((c) => (c.id === courseId ? { ...c, ...patch } : c)),
            }
          : s,
      ),
    );
  };

  const removeCourse = (semId: string, courseId: string) => {
    setIsExample(false);
    setSemesters((prev) =>
      prev.map((s) =>
        s.id === semId
          ? { ...s, courses: s.courses.filter((c) => c.id !== courseId) }
          : s,
      ),
    );
  };

  const completedSemesters = summary.semesters.filter((s) => s.gpa !== null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[32px] font-normal leading-[1.08] tracking-[-0.04em] text-[var(--text)] sm:text-[40px]">
            GPA <strong className="font-bold">Calculator</strong>
          </h1>
          <p className="mt-1.5 text-[14.5px] text-[var(--text-muted)]">
            Uses the Sri Lankan 4.0 UGC scale by default, with 4.2 and international scales.
          </p>
        </div>

        <label className="flex flex-col gap-1.5 sm:min-w-[300px]">
          <span className="text-[13px] font-medium text-[var(--text-muted)]">
            Grading scale
          </span>
          <select
            value={scaleId}
            onChange={(e) => setScaleId(e.target.value as GpaScaleId)}
            className="min-h-[44px] rounded-[14px] border border-[var(--line2)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
          >
            {Object.values(GPA_SCALES).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[13px] font-medium text-[var(--text-muted)]">
                  {scale.pct ? "Weighted average" : "Cumulative GPA"}
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-[40px] font-bold leading-none text-[var(--text)]">
                    {formatGpa(summary.gpa, scale)}
                  </span>
                  {!scale.pct && (
                    <span className="font-mono text-[16px] text-[var(--text-muted)]">
                      / {scale.max.toFixed(scale.max % 1 ? 1 : 2)}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-left sm:text-right">
                <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 text-[13px] font-medium text-[var(--accent)]">
                  {standingText}
                </span>
                <p className="mt-1.5 font-mono text-[13px] text-[var(--text-muted)]">
                  {summary.totalCredits} credits across {semesters.length} semester
                  {semesters.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </Card>

          {isExample && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[var(--line2)] bg-[var(--surface)] px-4 py-3 text-[14px] text-[var(--text-muted)]">
              <span>Example data loaded. Edit any course or clear it to start fresh.</span>
              <Button variant="secondary" type="button" onClick={clearExample}>
                Clear example
              </Button>
            </div>
          )}

          {semesters.map((sem, idx) => {
            const semStat = summary.semesters[idx];
            return (
              <Card key={sem.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    value={sem.name}
                    onChange={(e) => updateSemesterName(sem.id, e.target.value)}
                    aria-label="Semester name"
                    maxLength={40}
                    className="min-h-[44px] rounded-[8px] border border-transparent bg-transparent px-2 text-[18px] font-semibold text-[var(--text)] hover:border-[var(--border)] focus:border-[var(--border)] focus:bg-[var(--surface-2)]"
                  />
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-mono text-[13px] text-[var(--text)]">
                      {semStat?.gpa === null || semStat?.gpa === undefined
                        ? "No grades"
                        : `${scale.pct ? "Avg" : "GPA"} ${formatGpa(semStat.gpa, scale)} · ${semStat.credits} cr`}
                    </span>
                    <Button
                      variant="ghost"
                      type="button"
                      onClick={() => removeSemester(sem.id)}
                      aria-label={`Delete ${sem.name}`}
                    >
                      Remove
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  {sem.courses.map((course) => (
                    <div
                      key={course.id}
                      className="grid grid-cols-1 gap-2 rounded-[14px] border border-[var(--line2)] bg-[var(--surface-2)] p-2.5 sm:grid-cols-[1fr_88px_110px_auto_auto] sm:items-center"
                    >
                      <input
                        value={course.name}
                        onChange={(e) =>
                          updateCourse(sem.id, course.id, { name: e.target.value })
                        }
                        placeholder="Course name"
                        aria-label="Course name"
                        maxLength={80}
                        className="min-h-[44px] rounded-[14px] border border-[var(--line2)] bg-[var(--surface)] px-3 text-[15px] text-[var(--text)] placeholder:text-[var(--text-muted)]"
                      />
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={course.credits}
                        onChange={(e) =>
                          updateCourse(sem.id, course.id, {
                            credits: Number(e.target.value) || 0,
                          })
                        }
                        aria-label="Credits"
                        className="min-h-[44px] rounded-[14px] border border-[var(--line2)] bg-[var(--surface)] px-3 font-mono text-[15px] text-[var(--text)]"
                      />
                      {scale.pct ? (
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={0.5}
                          value={course.pct}
                          onChange={(e) =>
                            updateCourse(sem.id, course.id, { pct: e.target.value })
                          }
                          placeholder="%"
                          aria-label="Mark percent"
                          className="min-h-[44px] rounded-[14px] border border-[var(--line2)] bg-[var(--surface)] px-3 font-mono text-[15px] text-[var(--text)]"
                        />
                      ) : (
                        <select
                          value={course.grade}
                          onChange={(e) =>
                            updateCourse(sem.id, course.id, { grade: e.target.value })
                          }
                          aria-label="Grade"
                          className="min-h-[44px] rounded-[14px] border border-[var(--line2)] bg-[var(--surface)] px-3 font-mono text-[15px] text-[var(--text)]"
                        >
                          <option value="">–</option>
                          {(scale.grades ?? []).map(([g]) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                      )}
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-2 text-[13px] text-[var(--text-muted)]">
                        <input
                          type="checkbox"
                          checked={course.include}
                          onChange={(e) =>
                            updateCourse(sem.id, course.id, { include: e.target.checked })
                          }
                          className="h-4 w-4 accent-[var(--accent)]"
                        />
                        <span>GPA</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => removeCourse(sem.id, course.id)}
                        aria-label="Remove course"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--danger-text)]"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <div>
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => addCourse(sem.id)}
                  >
                    + Add course
                  </Button>
                </div>
              </Card>
            );
          })}

          <Button type="button" onClick={addSemester}>
            + Add semester
          </Button>
        </div>

        <aside className="space-y-4">
          <Card className="space-y-3">
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              What do I need?
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[13px] text-[var(--text-muted)]">
                  Target {scale.pct ? "%" : "GPA"}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={scale.max}
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  placeholder={scale.pct ? "70" : (scale.max * 0.85).toFixed(2)}
                  className="min-h-[44px] rounded-[14px] border border-[var(--line2)] bg-[var(--surface-2)] px-3 font-mono text-[15px] text-[var(--text)]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[13px] text-[var(--text-muted)]">
                  Credits left
                </span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={remainingCredits}
                  onChange={(e) => setRemainingCredits(e.target.value)}
                  placeholder="60"
                  className="min-h-[44px] rounded-[14px] border border-[var(--line2)] bg-[var(--surface-2)] px-3 font-mono text-[15px] text-[var(--text)]"
                />
              </label>
            </div>
            <p className="text-[14px] text-[var(--text-muted)]">
              {!targetResult ? (
                "Enter a target and remaining credits to calculate."
              ) : targetResult.status === "impossible" ? (
                <span className="text-[var(--danger-text)]">
                  Not reachable — requires {formatGpa(targetResult.required, scale)} above max{" "}
                  {scale.max}.
                </span>
              ) : targetResult.status === "secured" ? (
                <span className="text-[var(--accent)]">
                  Already secured even with minimum passing grades.
                </span>
              ) : (
                <span>
                  You need an average of{" "}
                  <strong className="font-mono text-[var(--text)]">
                    {formatGpa(targetResult.required, scale)}
                  </strong>{" "}
                  over your next {remainingCredits} credits.
                </span>
              )}
            </p>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              Semester trend
            </h2>
            {completedSemesters.length < 2 ? (
              <p className="text-[14px] text-[var(--text-muted)]">
                Add grades in a second semester to see your trend.
              </p>
            ) : (
              <div className="space-y-2">
                {completedSemesters.map((s, i) => (
                  <div key={s.id} className="flex items-center justify-between text-[14px]">
                    <span className="font-mono text-[var(--text-muted)]">S{i + 1}</span>
                    <div className="mx-3 h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${((s.gpa ?? 0) / scale.max) * 100}%` }}
                      />
                    </div>
                    <span className="font-mono text-[var(--text)]">
                      {formatGpa(s.gpa, scale)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-3">
            <h3 className="text-[16px] font-semibold text-[var(--text)]">
              {scale.name}
            </h3>
            {scale.grades && (
              <div className="grid grid-cols-3 gap-2">
                {scale.grades.map(([g, pts]) => (
                  <div
                    key={g}
                    className="flex items-center justify-between rounded-[14px] border border-[var(--line2)] bg-[var(--surface-2)] px-2.5 py-1.5 font-mono text-[13px]"
                  >
                    <span className="font-semibold text-[var(--text)]">{g}</span>
                    <span className="text-[var(--text-muted)]">{pts}</span>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[13px] text-[var(--text-muted)]">
              Thresholds:{" "}
              {scale.classes
                .filter(([v]) => v > 0)
                .map(([v, label]) => `${label} ${scale.pct ? `${v}%` : v.toFixed(2)}+`)
                .join(" · ")}
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
