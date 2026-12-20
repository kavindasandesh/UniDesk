"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@unidesk/ui/Card";
import {
  GPA_SCALES,
  calculateGpa,
  formatGpa,
  getClassification,
  type GpaScaleId,
} from "@/lib/gpa/calculator";

export function PublicGpaMini() {
  const [scaleId, setScaleId] = useState<GpaScaleId>("sa4");
  const [rows, setRows] = useState([
    { id: "1", name: "Mathematics", credits: 3, grade: "A" },
    { id: "2", name: "Programming", credits: 3, grade: "B+" },
    { id: "3", name: "Engineering Drawing", credits: 2, grade: "A-" },
  ]);

  const summary = useMemo(
    () =>
      calculateGpa(scaleId, [
        {
          id: "s1",
          name: "Quick Check",
          courses: rows.map((r) => ({
            id: r.id,
            name: r.name,
            credits: r.credits,
            grade: r.grade,
            pct: "",
            include: true,
          })),
        },
      ]),
    [scaleId, rows],
  );

  const scale = summary.scale;
  const standing = getClassification(summary.gpa, scale);

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[18px] font-semibold text-[var(--text)]">
          Quick GPA Check
        </h2>
        <select
          aria-label="Grading scale"
          value={scaleId}
          onChange={(e) => setScaleId(e.target.value as GpaScaleId)}
          className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
        >
          <option value="sa4">Sri Lanka · UGC 4.0</option>
          <option value="lk42">Sri Lanka · 4.2 (A+ = 4.2)</option>
        </select>
      </div>

      <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-2)] p-4">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-[12px] font-medium text-[var(--text-muted)]">
              Cumulative GPA
            </p>
            <p className="font-mono text-[32px] font-bold text-[var(--accent)]">
              {formatGpa(summary.gpa, scale)}
              <span className="text-[16px] text-[var(--text-muted)]">
                {" "}
                / {scale.max.toFixed(1)}
              </span>
            </p>
          </div>
          <span className="rounded-[999px] border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[13px] font-semibold text-[var(--text)]">
            {standing || "Add grades"}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {rows.map((row, idx) => (
          <div key={row.id} className="grid grid-cols-[1fr_80px_88px] gap-2">
            <input
              aria-label={`Course ${idx + 1} name`}
              value={row.name}
              onChange={(e) =>
                setRows((prev) =>
                  prev.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r)),
                )
              }
              placeholder="Module"
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
            />
            <input
              aria-label={`Course ${idx + 1} credits`}
              type="number"
              min={0.5}
              step={0.5}
              value={row.credits}
              onChange={(e) =>
                setRows((prev) =>
                  prev.map((r) =>
                    r.id === row.id ? { ...r, credits: Number(e.target.value) || 0 } : r,
                  ),
                )
              }
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-2.5 font-mono text-[14px] text-[var(--text)]"
            />
            <select
              aria-label={`Course ${idx + 1} grade`}
              value={row.grade}
              onChange={(e) =>
                setRows((prev) =>
                  prev.map((r) => (r.id === row.id ? { ...r, grade: e.target.value } : r)),
                )
              }
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-2 font-mono text-[14px] text-[var(--text)]"
            >
              {(GPA_SCALES[scaleId].grades ?? []).map(([g]) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() =>
            setRows((prev) => [
              ...prev,
              { id: `${Date.now()}`, name: "", credits: 3, grade: "A" },
            ])
          }
          className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[13px] font-medium text-[var(--text)]"
        >
          + Add course
        </button>
        <Link
          href="/gpa"
          className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent-fill)] px-4 text-[14px] font-semibold text-[var(--on-accent-fill)] no-underline"
        >
          Open Full GPA Tracker →
        </Link>
      </div>
    </Card>
  );
}
