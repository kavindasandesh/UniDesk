"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createAdminVacancy, updateAdminVacancy } from "@/lib/vacancy-actions";

export interface VacancyFormRecord {
  id?: string;
  title: string;
  company: string;
  type: string;
  field: string;
  location: string;
  deadline: string;
  description: string;
  eligibility: string;
  applyUrl: string;
  logoUrl: string;
  status: string;
}

export function VacancyForm({
  vacancy,
}: {
  vacancy?: VacancyFormRecord;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [logoUrl, setLogoUrl] = useState(vacancy?.logoUrl ?? "");
  const [previewUrl, setPreviewUrl] = useState("");

  async function uploadLogo(file: File) {
    setError("");
    setPreviewUrl(URL.createObjectURL(file));
    const formData = new FormData();
    formData.set("file", file);
    const response = await fetch("/api/vacancy-logo", {
      method: "POST",
      body: formData,
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || "Logo upload failed.");
      return;
    }
    setLogoUrl(result.objectKey);
  }

  async function submit(formData: FormData) {
    setError("");
    formData.set("logoUrl", logoUrl);
    const result = vacancy?.id
      ? await updateAdminVacancy(vacancy.id, formData)
      : await createAdminVacancy(formData);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/admin/vacancies");
  }

  return (
    <form action={submit} className="vacancy-form">
      <div className="vacancy-form-grid">
        <label>
          Role title
          <input name="title" defaultValue={vacancy?.title} required minLength={3} maxLength={120} />
        </label>
        <label>
          Company
          <input name="company" defaultValue={vacancy?.company} required minLength={2} maxLength={80} />
        </label>
        <label>
          Type
          <select name="type" defaultValue={vacancy?.type || "Internship"} required>
            <option>Internship</option>
            <option>Industrial training</option>
            <option>Graduate</option>
            <option>Part-time</option>
            <option>Entry-level</option>
          </select>
        </label>
        <label>
          Field
          <input name="field" defaultValue={vacancy?.field} maxLength={80} />
        </label>
        <label>
          Location
          <input name="location" defaultValue={vacancy?.location} maxLength={100} />
        </label>
        <label>
          Deadline
          <input name="deadline" type="date" defaultValue={vacancy?.deadline} />
        </label>
        <label className="vacancy-form-wide">
          Application URL
          <input name="applyUrl" type="url" defaultValue={vacancy?.applyUrl} required />
        </label>
        <label className="vacancy-form-wide">
          Description
          <textarea name="description" defaultValue={vacancy?.description} required minLength={10} maxLength={8000} rows={8} />
        </label>
        <label className="vacancy-form-wide">
          Eligibility
          <textarea name="eligibility" defaultValue={vacancy?.eligibility} maxLength={500} rows={4} />
        </label>
      </div>

      <fieldset className="vacancy-logo-field">
        <legend>Company logo</legend>
        <label htmlFor="vacancy-logo-input">
          Vacancy logo (PNG, JPG, or WebP, max 1 MB)
        </label>
        <input
          id="vacancy-logo-input"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void uploadLogo(file);
          }}
        />
        {(previewUrl || logoUrl) && (
          <div className="vacancy-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl || `/api/r2-preview?key=${encodeURIComponent(logoUrl)}`}
              alt="Vacancy logo preview"
            />
            <div>
              <strong>{vacancy?.company || "Company"}</strong>
              <span>{vacancy?.title || "Role title"}</span>
            </div>
          </div>
        )}
      </fieldset>

      {error && <p role="alert" className="admin-error">{error}</p>}
      <div className="vacancy-form-actions">
        <Link href="/admin/vacancies">Cancel</Link>
        <button type="submit">
          {vacancy?.id ? "Save changes" : "Save draft"}
        </button>
      </div>
    </form>
  );
}
