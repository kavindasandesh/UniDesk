"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Logo } from "@unidesk/ui/Logo";
import { Card } from "@unidesk/ui/Card";
import {
  SL_DISTRICTS,
  SL_GROUP_LABELS,
  SL_INSTITUTIONS,
  type InstitutionGroup,
} from "@/lib/lanka/institutions";

export default function UniversitiesPage() {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<InstitutionGroup | "all">("all");
  const [district, setDistrict] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SL_INSTITUTIONS.filter((inst) => {
      if (group !== "all" && inst.group !== group) return false;
      if (district !== "all" && inst.district !== district) return false;
      if (!q) return true;
      return (
        inst.name.toLowerCase().includes(q) ||
        inst.shortName.toLowerCase().includes(q) ||
        inst.district.toLowerCase().includes(q)
      );
    });
  }, [query, group, district]);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo variant="responsive" size="sm" href="/" />
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 text-[14px] font-medium text-[var(--text)] no-underline hover:bg-[var(--surface-2)]"
            >
              Log In
            </Link>
            <Link
              href="/signup"
              className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent-fill)] px-4 text-[14px] font-semibold text-[var(--on-accent-fill)] no-underline"
            >
              Create account
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-[32px] font-semibold tracking-tight">
            Sri Lankan Universities &amp; Institutes
          </h1>
          <p className="mt-2 max-w-[68ch] text-[15px] text-[var(--text-muted)]">
            Directory of {SL_INSTITUTIONS.length} Sri Lankan state universities, campuses, private institutes, and professional bodies supported on UniDesk.
          </p>
        </div>

        <Card className="grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1">
            <span className="text-[13px] text-[var(--text-muted)]">Search</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name, short code (UOM, UCSC, SLIIT...)"
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[13px] text-[var(--text-muted)]">Category</span>
            <select
              value={group}
              onChange={(e) => setGroup(e.target.value as InstitutionGroup | "all")}
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            >
              <option value="all">All categories</option>
              {(Object.entries(SL_GROUP_LABELS) as Array<[InstitutionGroup, string]>).map(
                ([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ),
              )}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[13px] text-[var(--text-muted)]">District</span>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            >
              <option value="all">All districts</option>
              {SL_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </Card>

        <p className="font-mono text-[13px] text-[var(--text-muted)]">
          Showing {filtered.length} of {SL_INSTITUTIONS.length} institutions
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((inst) => (
            <Card key={inst.name} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-[var(--text)]">
                  {inst.name}
                </h2>
                {inst.shortName && (
                  <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[12px] text-[var(--accent)]">
                    {inst.shortName}
                  </span>
                )}
              </div>
              <p className="text-[13px] text-[var(--text-muted)]">
                {SL_GROUP_LABELS[inst.group]}
                {inst.district ? ` · ${inst.district}` : ""}
              </p>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
