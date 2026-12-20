"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { PageHeroBanner } from "@/components/app/PageHeroBanner";
import { FormError } from "@unidesk/ui/FormError";
import {
  createResourceAction,
  createStudyResourceAction,
  incrementStudyResourceOpenAction,
  requestResourceAction,
  respondBorrowRequestAction,
  withdrawBorrowRequestAction,
} from "@/lib/resources/actions";
import {
  RESOURCE_CONDITION_LABELS,
  RESOURCE_CONDITIONS,
  type ResourceCondition,
} from "@/lib/resources/service";
import { useWorkspaceUx } from "@/components/app/WorkspaceUxProvider";
import { RESOURCE_CATEGORIES } from "@/lib/ux/format";

const MODE_LABELS: Record<string, string> = {
  sell: "For sale",
  lend: "For lending",
  exchange: "Exchange",
  free: "Free to share",
};

export interface ResourceItem {
  id: string;
  ownerId: string;
  ownerName: string | null;
  title: string;
  mode: string;
  condition: string;
  priceLkr: number;
  university: string;
  description: string;
}

export interface IncomingBorrowRequest {
  id: string;
  resourceId: string;
  resourceTitle: string;
  requesterName: string | null;
  message: string;
  status: string;
}

export interface SentBorrowRequest {
  id: string;
  resourceId: string;
  resourceTitle: string;
  message: string;
  status: string;
}

export interface StudyResourceItem {
  id: string;
  ownerId: string;
  ownerName: string | null;
  title: string;
  description: string;
  category: string;
  subject: string;
  university: string;
  faculty: string;
  department: string;
  url: string;
  tags: string[];
  downloads: number;
  createdAt: string;
}

export function ResourcesWorkspace({
  initialItems,
  initialIncoming,
  initialMyRequests,
  initialStudyResources = [],
}: {
  initialItems: ResourceItem[];
  initialIncoming: IncomingBorrowRequest[];
  initialMyRequests: SentBorrowRequest[];
  initialStudyResources?: StudyResourceItem[];
}) {
  const router = useRouter();
  const { openReportModal, copyToClipboard } = useWorkspaceUx();
  const [activeTab, setActiveTab] = useState<"components" | "digital">("components");
  const [studyQuery, setStudyQuery] = useState("");
  const [studyCategory, setStudyCategory] = useState("all");
  const [showStudyCreate, setShowStudyCreate] = useState(false);
  const [srTitle, setSrTitle] = useState("");
  const [srCategory, setSrCategory] = useState<string>(RESOURCE_CATEGORIES[0]);
  const [srSubject, setSrSubject] = useState("");
  const [srUniversity, setSrUniversity] = useState("");
  const [srUrl, setSrUrl] = useState("");
  const [srDescription, setSrDescription] = useState("");

  const [modeFilter, setModeFilter] = useState<string>("all");
  const [conditionFilter, setConditionFilter] = useState<string>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<"sell" | "lend" | "exchange" | "free">("lend");
  const [condition, setCondition] = useState<ResourceCondition>("good");
  const [priceLkr, setPriceLkr] = useState("0");
  const [university, setUniversity] = useState("");
  const [description, setDescription] = useState("");

  const [requestMessages, setRequestMessages] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    return initialItems.filter((item) => {
      if (modeFilter !== "all" && item.mode !== modeFilter) return false;
      if (conditionFilter !== "all" && item.condition !== conditionFilter) return false;
      return true;
    });
  }, [initialItems, modeFilter, conditionFilter]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createResourceAction({
      title,
      mode,
      condition,
      priceLkr: Number(priceLkr) || 0,
      university,
      description,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setShowCreate(false);
    setTitle("");
    setDescription("");
    setNotice("Listing posted.");
    router.refresh();
  };

  const handleRequest = async (resourceId: string) => {
    const message = requestMessages[resourceId]?.trim() ?? "";
    setBusy(true);
    setError(null);
    setNotice(null);
    const res = await requestResourceAction({ resourceId, message });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setRequestMessages((prev) => ({ ...prev, [resourceId]: "" }));
    setNotice("Request sent to the owner.");
    router.refresh();
  };

  const handleRespond = async (requestId: string, status: "accepted" | "declined") => {
    setBusy(true);
    setError(null);
    const res = await respondBorrowRequestAction({ requestId, status });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  };

  const handleWithdraw = async (requestId: string) => {
    setBusy(true);
    setError(null);
    const res = await withdrawBorrowRequestAction(requestId);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  };

  const filteredStudy = useMemo(() => {
    const q = studyQuery.trim().toLowerCase();
    return initialStudyResources.filter((sr) => {
      if (studyCategory !== "all" && sr.category !== studyCategory) return false;
      if (!q) return true;
      return `${sr.title} ${sr.subject} ${sr.description} ${sr.university} ${sr.tags.join(" ")}`
        .toLowerCase()
        .includes(q);
    });
  }, [initialStudyResources, studyQuery, studyCategory]);

  const handleCreateStudy = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createStudyResourceAction({
      title: srTitle,
      category: srCategory,
      subject: srSubject,
      university: srUniversity,
      url: srUrl,
      description: srDescription,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setShowStudyCreate(false);
    setSrTitle("");
    setSrSubject("");
    setSrUrl("");
    setSrDescription("");
    setNotice("Study resource shared.");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <PageHeroBanner
        image="/images/lab-coats.jpg"
        kicker="Lab gear · components · lecture notes · past papers"
        titlePrefix="Resource"
        titleBold="Marketplace"
        subtitle="Lend, share, exchange, or sell lab gear and share lecture notes & past papers across Sri Lankan universities."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setActiveTab("digital");
                setShowStudyCreate((v) => !v);
              }}
              className="inline-flex h-[46px] items-center rounded-full border border-white/30 bg-white/15 px-5 text-[13.5px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25"
            >
              {showStudyCreate && activeTab === "digital" ? "Close Study Form" : "+ Share Study Resource"}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("components");
                setShowCreate((v) => !v);
              }}
              className="inline-flex h-[46px] items-center rounded-full bg-[var(--accent-fill)] px-5 text-[13.5px] font-bold text-[var(--on-accent-fill)] transition-[filter] hover:brightness-95"
            >
              {showCreate && activeTab === "components" ? "Close Form" : "+ Post Resource"}
            </button>
          </>
        }
      />

      <div role="tablist" aria-label="Resource Marketplace sections" className="flex flex-wrap gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "components"}
          onClick={() => setActiveTab("components")}
          className={`h-[44px] cursor-pointer rounded-full px-5 text-[13.5px] font-semibold transition-colors ${
            activeTab === "components"
              ? "bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
              : "bg-[var(--soft)] text-[var(--text)] hover:bg-[var(--surface-hover)]"
          }`}
        >
          Lab Gear &amp; Components ({initialItems.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "digital"}
          onClick={() => setActiveTab("digital")}
          className={`min-h-[44px] rounded-[8px] border px-4 text-[14px] font-medium ${
            activeTab === "digital"
              ? "border-[var(--accent)] bg-[var(--accent-fill)] text-[var(--on-accent-fill)] font-semibold"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
          }`}
        >
          Study Resources ({initialStudyResources.length})
        </button>
      </div>

      <FormError message={error} />
      {notice && (
        <div
          role="status"
          className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-4 py-3 text-[14px] text-[var(--accent)]"
        >
          {notice}
        </div>
      )}

      {showCreate && (
        <Card>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Item title (e.g. Arduino Mega + Sensor Kit)"
              required
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <select
              value={mode}
              onChange={(e) =>
                setMode(e.target.value as "sell" | "lend" | "exchange" | "free")
              }
              aria-label="Listing mode"
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            >
              {Object.entries(MODE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as ResourceCondition)}
              aria-label="Condition"
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            >
              {RESOURCE_CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {RESOURCE_CONDITION_LABELS[c]}
                </option>
              ))}
            </select>
            {mode === "sell" ? (
              <input
                type="number"
                min={0}
                value={priceLkr}
                onChange={(e) => setPriceLkr(e.target.value)}
                placeholder="Price (LKR)"
                aria-label="Price LKR"
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 font-mono text-[15px] text-[var(--text)]"
              />
            ) : (
              <input
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="University / Campus"
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
              />
            )}
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Details, pickup location, or swap preferences"
              rows={2}
              className="sm:col-span-2 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3 text-[15px] text-[var(--text)]"
            />
            <div>
              <Button type="submit" loading={busy}>
                Publish Listing
              </Button>
            </div>
          </form>
        </Card>
      )}

      {activeTab === "digital" ? (
        <div className="space-y-5">
          {showStudyCreate && (
            <Card>
              <form onSubmit={handleCreateStudy} className="grid gap-3 sm:grid-cols-2">
                <input
                  value={srTitle}
                  onChange={(e) => setSrTitle(e.target.value)}
                  placeholder="Title (e.g. ME3021 Fluid Mechanics Notes 2025)"
                  required
                  className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)] sm:col-span-2"
                />
                <select
                  value={srCategory}
                  onChange={(e) => setSrCategory(e.target.value)}
                  aria-label="Study resource category"
                  className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
                >
                  {RESOURCE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  value={srSubject}
                  onChange={(e) => setSrSubject(e.target.value)}
                  placeholder="Subject / module code"
                  className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
                />
                <input
                  value={srUniversity}
                  onChange={(e) => setSrUniversity(e.target.value)}
                  placeholder="University (optional)"
                  className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
                />
                <input
                  type="url"
                  value={srUrl}
                  onChange={(e) => setSrUrl(e.target.value)}
                  placeholder="https://drive.google.com/… (link to file)"
                  required
                  className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
                />
                <textarea
                  value={srDescription}
                  onChange={(e) => setSrDescription(e.target.value)}
                  placeholder="What it covers, semester/year..."
                  rows={2}
                  className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3 text-[15px] text-[var(--text)] sm:col-span-2"
                />
                <div className="sm:col-span-2">
                  <Button type="submit" loading={busy}>
                    Share Study Resource
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <div className="flex flex-wrap gap-3">
            <input
              type="search"
              value={studyQuery}
              onChange={(e) => setStudyQuery(e.target.value)}
              placeholder="Search notes, past papers, subjects…"
              aria-label="Search study resources"
              className="min-h-[44px] flex-1 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-3 text-[15px] text-[var(--text)]"
            />
            <select
              value={studyCategory}
              onChange={(e) => setStudyCategory(e.target.value)}
              aria-label="Filter study resources by category"
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)]"
            >
              <option value="all">All categories</option>
              {RESOURCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {filteredStudy.length === 0 ? (
            <Card>
              <p className="text-[15px] text-[var(--text-muted)]">
                No study resources match yet. Share lecture notes or past papers using the button above.
              </p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredStudy.map((sr) => (
                <Card key={sr.id} className="flex flex-col justify-between gap-3 p-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[12px] text-[var(--accent)]">
                        {sr.category}
                      </span>
                      <span className="font-mono text-[12px] text-[var(--text-muted)]">
                        {sr.downloads} opens
                      </span>
                    </div>
                    <h2 className="text-[18px] font-semibold text-[var(--text)]">
                      {sr.title}
                    </h2>
                    <p className="text-[13px] text-[var(--text-muted)]">
                      {[sr.subject, sr.university, sr.ownerName ?? "Student"]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {sr.description && (
                      <p className="text-[14px] text-[var(--text-muted)]">{sr.description}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={sr.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => void incrementStudyResourceOpenAction(sr.id)}
                      className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[var(--accent)] px-4 text-[14px] font-semibold text-[var(--on-accent)] no-underline"
                    >
                      Open Resource ↗
                    </a>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() =>
                        void copyToClipboard(`${sr.title}\n${sr.url}`, "Resource link copied.")
                      }
                    >
                      Copy Link
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        openReportModal({
                          targetType: "resource",
                          targetId: sr.id,
                          targetTitle: sr.title,
                        })
                      }
                    >
                      Report
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setModeFilter("all")}
            className={`min-h-[44px] rounded-full border px-4 text-[13px] font-medium ${
              modeFilter === "all"
                ? "border-[var(--accent)] bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
            }`}
          >
            All modes
          </button>
          {Object.entries(MODE_LABELS).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setModeFilter(k)}
              className={`min-h-[44px] rounded-full border px-4 text-[13px] font-medium ${
                modeFilter === k
                  ? "border-[var(--accent)] bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2">
          <span className="text-[13px] text-[var(--text-muted)]">Condition</span>
          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            aria-label="Filter by condition"
            className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)]"
          >
            <option value="all">All conditions</option>
            {RESOURCE_CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {RESOURCE_CONDITION_LABELS[c]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <p className="text-[15px] text-[var(--text-muted)]">
            No listings match the selected filters yet.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const condLabel =
              RESOURCE_CONDITION_LABELS[item.condition as ResourceCondition] ??
              item.condition;
            return (
              <Card key={item.id} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[12px] text-[var(--accent)]">
                    {MODE_LABELS[item.mode] ?? item.mode}
                  </span>
                  <span className="font-mono text-[13px] text-[var(--text-muted)]">
                    {item.mode === "sell"
                      ? `LKR ${item.priceLkr.toLocaleString()}`
                      : condLabel}
                  </span>
                </div>
                <h2 className="text-[18px] font-semibold text-[var(--text)]">
                  {item.title}
                </h2>
                <p className="text-[13px] text-[var(--text-muted)]">
                  {item.ownerName ?? "Student"}
                  {item.university ? ` · ${item.university}` : ""} · {condLabel}
                </p>
                {item.description && (
                  <p className="text-[14px] text-[var(--text-muted)]">
                    {item.description}
                  </p>
                )}
                <div className="flex gap-2">
                  <input
                    value={requestMessages[item.id] ?? ""}
                    onChange={(e) =>
                      setRequestMessages((prev) => ({
                        ...prev,
                        [item.id]: e.target.value,
                      }))
                    }
                    placeholder="Message owner to borrow/claim..."
                    className="min-h-[44px] flex-1 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => handleRequest(item.id)}
                  >
                    Request
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() =>
                      openReportModal({
                        targetType: "listing",
                        targetId: item.id,
                        targetTitle: item.title,
                      })
                    }
                  >
                    Report
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {initialIncoming.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            Incoming Requests
          </h2>
          <div className="space-y-2">
            {initialIncoming.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3"
              >
                <div>
                  <div className="text-[14px] font-medium text-[var(--text)]">
                    {req.resourceTitle} · {req.requesterName ?? "Student"}
                  </div>
                  <div className="text-[13px] text-[var(--text-muted)]">{req.message}</div>
                </div>
                {req.status === "pending" ? (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      onClick={() => handleRespond(req.id, "accepted")}
                    >
                      Accept
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => handleRespond(req.id, "declined")}
                    >
                      Decline
                    </Button>
                  </div>
                ) : (
                  <span className="font-mono text-[13px] uppercase text-[var(--accent)]">
                    {req.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {initialMyRequests.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            My Borrow Requests
          </h2>
          <div className="space-y-2">
            {initialMyRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3"
              >
                <div>
                  <div className="text-[14px] font-medium text-[var(--text)]">
                    {req.resourceTitle}
                  </div>
                  <div className="text-[13px] text-[var(--text-muted)]">{req.message}</div>
                </div>
                {req.status === "pending" ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => handleWithdraw(req.id)}
                  >
                    Withdraw
                  </Button>
                ) : (
                  <span className="font-mono text-[13px] uppercase text-[var(--text-muted)]">
                    {req.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
      </>
      )}
    </div>
  );
}
