"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FormError } from "@/components/ui/FormError";
import {
  changeAdminVacancyStatus,
  createAdminVacancy,
  createLogoUploadUrl,
  updateAdminVacancy,
} from "@/lib/api/vacancies";
import type { DbVacancyRecord } from "@/lib/vacancies/service";
import {
  ALLOWED_LOGO_MIME_TYPES,
  MAX_LOGO_BYTES,
  VACANCY_TYPES,
  type VacancyStatus,
  type VacancyInput,
} from "@/lib/validation/vacancies";

const EMPTY_FORM: VacancyInput = {
  title: "",
  company: "",
  type: "Internship",
  field: "",
  location: "",
  deadline: "",
  description: "",
  eligibility: "",
  applyUrl: "",
  logoUrl: "",
};

export function AdminVacanciesManager({
  initialVacancies,
}: {
  initialVacancies: DbVacancyRecord[];
}) {
  const [items, setItems] = useState<DbVacancyRecord[]>(initialVacancies);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<VacancyInput>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleEdit = (vacancy: DbVacancyRecord) => {
    setEditingId(vacancy.id);
    setError(null);
    setStatusMessage(null);
    setForm({
      title: vacancy.title,
      company: vacancy.company,
      type: (VACANCY_TYPES.includes(vacancy.type as VacancyInput["type"])
        ? vacancy.type
        : "Internship") as VacancyInput["type"],
      field: vacancy.field ?? "",
      location: vacancy.location ?? "",
      deadline: vacancy.deadline ?? "",
      description: vacancy.description,
      eligibility: vacancy.eligibility ?? "",
      applyUrl: vacancy.applyUrl,
      logoUrl: vacancy.logoUrl ?? "",
    });
  };

  const handleLogoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setStatusMessage(null);

    if (
      !ALLOWED_LOGO_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_LOGO_MIME_TYPES)[number],
      )
    ) {
      setError("Logo must be a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size <= 0 || file.size > MAX_LOGO_BYTES) {
      setError("Logo must be 1 MB or smaller.");
      return;
    }

    setUploadingLogo(true);
    try {
      const presigned = await createLogoUploadUrl({
        filename: file.name,
        contentType: file.type as (typeof ALLOWED_LOGO_MIME_TYPES)[number],
        sizeBytes: file.size,
      });
      if (!presigned.ok) {
        setError(presigned.error);
        return;
      }

      const uploadRes = await fetch(presigned.data.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!uploadRes.ok) {
        setError("Failed to upload logo to storage.");
        return;
      }

      setForm((prev) => ({ ...prev, logoUrl: presigned.data.objectKey }));
      setStatusMessage("Company logo uploaded.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setStatusMessage(null);
    setSubmitting(true);

    try {
      const result = editingId
        ? await updateAdminVacancy(editingId, form)
        : await createAdminVacancy(form);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      if (editingId) {
        setItems((prev) =>
          prev.map((item) => (item.id === editingId ? result.data : item)),
        );
        setStatusMessage("Vacancy updated.");
      } else {
        setItems((prev) => [result.data, ...prev]);
        setStatusMessage("Vacancy saved as draft.");
      }
      resetForm();
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, status: VacancyStatus) => {
    setError(null);
    setStatusMessage(null);
    const result = await changeAdminVacancyStatus(id, status);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.id === id ? result.data : item)),
    );
    setStatusMessage(`Vacancy status changed to ${status}.`);
  };

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[20px] font-semibold text-[var(--text)]">
            {editingId ? "Edit Vacancy" : "Create Vacancy"}
          </h2>
          {editingId && (
            <Button type="button" variant="ghost" onClick={resetForm}>
              Cancel edit
            </Button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FormError message={error} />

          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-[14px] text-[var(--text)]"
            >
              {statusMessage}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="vac-title" className="text-[14px] font-medium">
                Role title
              </label>
              <input
                id="vac-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[16px]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="vac-company" className="text-[14px] font-medium">
                Company
              </label>
              <input
                id="vac-company"
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[16px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="vac-type" className="text-[14px] font-medium">
                Type
              </label>
              <select
                id="vac-type"
                value={form.type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    type: e.target.value as VacancyInput["type"],
                  })
                }
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[16px]"
              >
                {VACANCY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="vac-field" className="text-[14px] font-medium">
                Field
              </label>
              <input
                id="vac-field"
                value={form.field ?? ""}
                onChange={(e) => setForm({ ...form, field: e.target.value })}
                placeholder="e.g. Software & Computing"
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[16px]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="vac-deadline" className="text-[14px] font-medium">
                Closing date (optional)
              </label>
              <input
                id="vac-deadline"
                type="date"
                value={form.deadline ?? ""}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[16px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="vac-location" className="text-[14px] font-medium">
                Location
              </label>
              <input
                id="vac-location"
                value={form.location ?? ""}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Colombo 03 · Hybrid"
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[16px]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="vac-apply-url" className="text-[14px] font-medium">
                Apply URL
              </label>
              <input
                id="vac-apply-url"
                type="url"
                required
                value={form.applyUrl}
                onChange={(e) => setForm({ ...form, applyUrl: e.target.value })}
                placeholder="https://company.com/careers"
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[16px]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="vac-eligibility" className="text-[14px] font-medium">
              Eligibility
            </label>
            <input
              id="vac-eligibility"
              value={form.eligibility ?? ""}
              onChange={(e) =>
                setForm({ ...form, eligibility: e.target.value })
              }
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[16px]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="vac-description" className="text-[14px] font-medium">
              Description
            </label>
            <textarea
              id="vac-description"
              required
              rows={4}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[16px]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="vac-logo" className="text-[14px] font-medium">
              Company logo (PNG, JPG, WebP under 1 MB)
            </label>
            <input
              id="vac-logo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploadingLogo}
              onChange={handleLogoChange}
              className="min-h-[44px] text-[14px] text-[var(--text-muted)]"
            />
            {form.logoUrl && (
              <p className="font-mono text-[12px] text-[var(--text-muted)]">
                Logo key: {form.logoUrl}
              </p>
            )}
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={submitting}>
              {editingId ? "Save Changes" : "Save as Draft"}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="flex flex-col gap-4 p-6">
        <h2 className="text-[20px] font-semibold text-[var(--text)]">
          Manage Vacancies ({items.length})
        </h2>

        {items.length === 0 ? (
          <p className="text-[14px] text-[var(--text-muted)]">
            No vacancies created yet.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-[var(--border)]">
            {items.map((vacancy) => (
              <li
                key={vacancy.id}
                className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-semibold text-[var(--text)]">
                    {vacancy.title}
                  </p>
                  <p className="truncate text-[14px] text-[var(--text-muted)]">
                    {vacancy.company} · {vacancy.type} ·{" "}
                    <span className="font-mono">{vacancy.status}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleEdit(vacancy)}
                  >
                    Edit
                  </Button>
                  {vacancy.status !== "published" && (
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() =>
                        handleStatusChange(vacancy.id, "published")
                      }
                    >
                      Publish
                    </Button>
                  )}
                  {vacancy.status !== "closed" && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => handleStatusChange(vacancy.id, "closed")}
                    >
                      Close
                    </Button>
                  )}
                  {vacancy.status !== "hidden" && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => handleStatusChange(vacancy.id, "hidden")}
                    >
                      Hide
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
