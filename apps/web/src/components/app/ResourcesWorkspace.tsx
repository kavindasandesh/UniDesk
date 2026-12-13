"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { FormError } from "@unidesk/ui/FormError";
import {
  createResourceAction,
  requestResourceAction,
  respondBorrowRequestAction,
  withdrawBorrowRequestAction,
} from "@/lib/resources/actions";
import {
  RESOURCE_CONDITION_LABELS,
  RESOURCE_CONDITIONS,
  type ResourceCondition,
} from "@/lib/resources/service";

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

export function ResourcesWorkspace({
  initialItems,
  initialIncoming,
  initialMyRequests,
}: {
  initialItems: ResourceItem[];
  initialIncoming: IncomingBorrowRequest[];
  initialMyRequests: SentBorrowRequest[];
}) {
  const router = useRouter();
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[var(--text)]">
            Borrow &amp; Share · Components
          </h1>
          <p className="mt-1 text-[15px] text-[var(--text-muted)]">
            Lend, share, exchange, or sell lab kits, textbooks, and electronics with students.
          </p>
        </div>
        <Button type="button" onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? "Close Form" : "+ Post Resource"}
        </Button>
      </div>

      <FormError message={error} />
      {notice && (
        <div
          role="status"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-[14px] text-[var(--accent)]"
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
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <select
              value={mode}
              onChange={(e) =>
                setMode(e.target.value as "sell" | "lend" | "exchange" | "free")
              }
              aria-label="Listing mode"
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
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
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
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
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 font-mono text-[15px] text-[var(--text)]"
              />
            ) : (
              <input
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="University / Campus"
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
              />
            )}
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Details, pickup location, or swap preferences"
              rows={2}
              className="sm:col-span-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[15px] text-[var(--text)]"
            />
            <div>
              <Button type="submit" loading={busy}>
                Publish Listing
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setModeFilter("all")}
            className={`min-h-[44px] rounded-full border px-4 text-[13px] font-medium ${
              modeFilter === "all"
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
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
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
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
            className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)]"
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
                    className="min-h-[44px] flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => handleRequest(item.id)}
                  >
                    Request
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
                className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] p-3"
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
                className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] p-3"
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
    </div>
  );
}
