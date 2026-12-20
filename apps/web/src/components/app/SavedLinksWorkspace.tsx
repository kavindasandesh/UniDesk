"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { PageHeroBanner } from "@/components/app/PageHeroBanner";
import { useWorkspaceUx } from "@/components/app/WorkspaceUxProvider";
import {
  deleteSavedLinkAction,
  saveLinkAction,
  shareSavedLinksToResourcesAction,
  toggleSavedLinkFlagAction,
  type SavedLinkRecord,
} from "@/lib/links/actions";
import {
  LINK_TYPES,
  getUrlHostname,
  guessTitleFromUrl,
  normalizeSafeHttpUrl,
  parseTags,
} from "@/lib/links/service";
import { timeAgo } from "@/lib/ux/format";

const INPUT_CLASS =
  "min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-2 text-[16px] text-[var(--text)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]";

export function SavedLinksWorkspace({
  initialLinks,
}: {
  initialLinks: SavedLinkRecord[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast, copyToClipboard } = useWorkspaceUx();

  const [links, setLinks] = useState<SavedLinkRecord[]>(initialLinks);
  const [quickUrl, setQuickUrl] = useState("");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [favOnly, setFavOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Add/Edit modal state
  const [editing, setEditing] = useState<{
    id?: string;
    url: string;
    title: string;
    description: string;
    category: string;
    tagsInput: string;
  } | null>(() =>
    searchParams.get("new") === "1"
      ? {
          url: "",
          title: "",
          description: "",
          category: "",
          tagsInput: "",
        }
      : null,
  );
  const [saving, setSaving] = useState(false);

  // Confirm dialogs
  const [confirmDelete, setConfirmDelete] = useState<SavedLinkRecord | null>(null);
  const [confirmShareOpen, setConfirmShareOpen] = useState(false);

  const [prevInitialLinks, setPrevInitialLinks] = useState(initialLinks);
  if (initialLinks !== prevInitialLinks) {
    setPrevInitialLinks(initialLinks);
    setLinks(initialLinks);
  }

  useEffect(() => {
    if (!editing && !confirmDelete && !confirmShareOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (confirmShareOpen) setConfirmShareOpen(false);
        else if (confirmDelete) setConfirmDelete(null);
        else if (editing) setEditing(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, confirmDelete, confirmShareOpen]);

  const categories = useMemo(
    () =>
      Array.from(new Set(links.map((l) => l.category).filter(Boolean))).sort(),
    [links],
  );

  const filteredLinks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...links]
      .filter((l) => {
        if (typeFilter && l.type !== typeFilter) return false;
        if (categoryFilter && l.category !== categoryFilter) return false;
        if (favOnly && !l.favourite) return false;
        if (q) {
          const hay = `${l.title} ${l.url} ${l.description} ${l.tags.join(" ")} ${l.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          Number(b.pinned) - Number(a.pinned) ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }, [links, typeFilter, categoryFilter, favOnly, query]);

  const handleQuickPasteSubmit = (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizeSafeHttpUrl(quickUrl);
    if (!normalized) {
      toast("Enter a valid web address (http or https).", "error");
      return;
    }
    setQuickUrl("");
    setEditing({
      url: normalized,
      title: guessTitleFromUrl(normalized),
      description: "",
      category: "",
      tagsInput: "",
    });
  };

  const handleSaveModal = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const normalized = normalizeSafeHttpUrl(editing.url);
    if (!normalized) {
      toast("Enter a valid http or https web address.", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await saveLinkAction({
        id: editing.id,
        url: normalized,
        title: editing.title.trim() || guessTitleFromUrl(normalized),
        description: editing.description.trim(),
        category: editing.category.trim(),
        tags: parseTags(editing.tagsInput),
      });
      if (!res.ok) {
        toast(res.error, "error");
        return;
      }
      setLinks((prev) => {
        const exists = prev.some((x) => x.id === res.link.id);
        return exists
          ? prev.map((x) => (x.id === res.link.id ? res.link : x))
          : [res.link, ...prev];
      });
      toast(editing.id ? "Link updated." : "Link saved.");
      setEditing(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFlag = async (id: string, field: "pinned" | "favourite") => {
    setLinks((prev) =>
      prev.map((l) => (l.id === id ? { ...l, [field]: !l[field] } : l)),
    );
    const res = await toggleSavedLinkFlagAction({ id, field });
    if (!res.ok) {
      toast(res.error, "error");
      router.refresh();
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const id = confirmDelete.id;
    setConfirmDelete(null);
    setLinks((prev) => prev.filter((l) => l.id !== id));
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    const res = await deleteSavedLinkAction(id);
    if (!res.ok) {
      toast(res.error, "error");
      router.refresh();
      return;
    }
    toast("Link deleted.");
  };

  const handleBulkCopy = async () => {
    const chosen = links.filter((l) => selectedIds.includes(l.id));
    if (chosen.length === 0) return;
    const text = chosen.map((l) => `${l.title}\n${l.url}`).join("\n\n");
    await copyToClipboard(text, "Links copied. Paste them into a chat or email.");
  };

  const handleConfirmBulkShare = async () => {
    setConfirmShareOpen(false);
    const res = await shareSavedLinksToResourcesAction(selectedIds);
    if (!res.ok) {
      toast(res.error, "error");
      return;
    }
    setSelectedIds([]);
    toast(`Shared ${res.shared} link${res.shared === 1 ? "" : "s"} to Resources.`);
  };

  return (
    <div className="space-y-6">
      <PageHeroBanner
        image="/images/library.jpg"
        kicker="Lectures · papers · courses · personal bookmarks"
        titlePrefix="Saved"
        titleBold="Links"
        subtitle="Tutorials, papers, lecture videos and sites you want to come back to."
        actions={
          <button
            type="button"
            onClick={() =>
              setEditing({
                url: "",
                title: "",
                description: "",
                category: "",
                tagsInput: "",
              })
            }
            className="inline-flex h-[46px] items-center rounded-full bg-[var(--accent-fill)] px-5 text-[13.5px] font-bold text-[var(--on-accent-fill)] transition-[filter] hover:brightness-95"
          >
            + Add Manually
          </button>
        }
      />

      {/* Quick Paste Bar */}
      <Card className="p-4">
        <form onSubmit={handleQuickPasteSubmit} className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            inputMode="url"
            value={quickUrl}
            onChange={(e) => setQuickUrl(e.target.value)}
            placeholder="Paste a link, e.g. https://www.youtube.com/watch?v=… or https://arxiv.org/…"
            aria-label="Link address"
            className={`${INPUT_CLASS} min-w-[220px] flex-1`}
          />
          <Button type="submit">+ Save Link</Button>
        </form>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search links, tags, domains…"
          aria-label="Search saved links"
          className={`${INPUT_CLASS} w-full sm:w-64`}
        />

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by link type">
          {["", ...LINK_TYPES].map((t) => {
            const active = typeFilter === t;
            return (
              <button
                key={t || "all"}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`min-h-[44px] rounded-[999px] border px-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {t ? `${t}s` : "All"}
              </button>
            );
          })}
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className={INPUT_CLASS}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-3 text-[14px] font-medium text-[var(--text)]">
          <input
            type="checkbox"
            checked={favOnly}
            onChange={(e) => setFavOnly(e.target.checked)}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Favourites
        </label>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div
          role="region"
          aria-label="Bulk actions for selected links"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--accent)]/40 bg-[var(--surface)] px-4 py-3"
        >
          <span className="font-mono text-[14px] text-[var(--text)]">
            <strong>{selectedIds.length}</strong> selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" onClick={handleBulkCopy}>
              Copy as List
            </Button>
            <Button
              type="button"
              onClick={() => setConfirmShareOpen(true)}
            >
              Share to Resources
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSelectedIds([])}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Links List */}
      {filteredLinks.length === 0 ? (
        <Card className="p-8 text-center">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            {links.length > 0 ? "No links match these filters" : "No saved links yet"}
          </h2>
          <p className="mt-1 text-[15px] text-[var(--text-muted)]">
            {links.length > 0
              ? "Try clearing your search or switching to All types."
              : "Paste a web address above — YouTube videos, research papers and courses are recognised automatically."}
          </p>
        </Card>
      ) : (
        <Card className="divide-y divide-[var(--border)] p-0">
          {filteredLinks.map((link) => {
            const checked = selectedIds.includes(link.id);
            const domain = getUrlHostname(link.url);
            return (
              <div
                key={link.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    aria-label={`Select ${link.title}`}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked
                          ? [...prev, link.id]
                          : prev.filter((x) => x !== link.id),
                      )
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[16px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] font-mono text-[13px] font-bold text-[var(--accent)]">
                    {link.type === "Video"
                      ? "▶"
                      : link.type === "Paper"
                        ? "PDF"
                        : link.type === "Course"
                          ? "EDU"
                          : (domain[0] ?? "W").toUpperCase()}
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {link.pinned && (
                      <span className="rounded-[999px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-2 py-0.5 font-mono text-[11px] text-[var(--accent)]">
                        Pinned
                      </span>
                    )}
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[16px] font-semibold text-[var(--text)] no-underline hover:text-[var(--accent)]"
                    >
                      {link.title}
                    </a>
                    <span className="rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                      {link.type}
                    </span>
                  </div>

                  <p className="font-mono text-[12px] text-[var(--text-muted)]">
                    {domain}
                    {link.category ? ` · ${link.category}` : ""} · saved{" "}
                    {timeAgo(link.createdAt)}
                  </p>

                  {link.description && (
                    <p className="text-[14px] text-[var(--text-muted)]">
                      {link.description}
                    </p>
                  )}

                  {link.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {link.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[12px] text-[var(--text-muted)]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${link.title} in new tab`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[13px] font-medium text-[var(--text)] no-underline hover:bg-[var(--mint-bg)]"
                  >
                    Open ↗
                  </a>
                  <button
                    type="button"
                    aria-label={link.pinned ? "Unpin link" : "Pin link"}
                    onClick={() => handleToggleFlag(link.id, "pinned")}
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border px-2.5 text-[13px] font-medium ${
                      link.pinned
                        ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    Pin
                  </button>
                  <button
                    type="button"
                    aria-label={link.favourite ? "Remove favourite" : "Favourite link"}
                    onClick={() => handleToggleFlag(link.id, "favourite")}
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border px-2.5 text-[14px] ${
                      link.favourite
                        ? "border-[var(--warning)] bg-[var(--warning)]/15 text-[var(--warning)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    ★
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit ${link.title}`}
                    onClick={() =>
                      setEditing({
                        id: link.id,
                        url: link.url,
                        title: link.title,
                        description: link.description,
                        category: link.category,
                        tagsInput: link.tags.join(", "),
                      })
                    }
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[13px] text-[var(--text)] hover:bg-[var(--mint-bg)]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${link.title}`}
                    onClick={() => setConfirmDelete(link)}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[13px] text-[var(--danger-text)] hover:border-[var(--danger)]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {/* Add / Edit Link Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-link-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-lg rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2
                id="save-link-dialog-title"
                className="text-[20px] font-bold text-[var(--text)]"
              >
                {editing.id ? "Edit Link" : "Save Link"}
              </h2>
              <button
                type="button"
                aria-label="Close save link dialog"
                onClick={() => setEditing(null)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="mt-4 space-y-4">
              <div>
                <label htmlFor="lk-url" className="block text-[14px] font-medium text-[var(--text)]">
                  Address
                </label>
                <input
                  id="lk-url"
                  type="url"
                  autoFocus
                  required
                  value={editing.url}
                  onChange={(e) => {
                    const nextUrl = e.target.value;
                    setEditing((prev) =>
                      prev
                        ? {
                            ...prev,
                            url: nextUrl,
                          }
                        : null,
                    );
                  }}
                  onBlur={() => {
                    const norm = normalizeSafeHttpUrl(editing.url);
                    if (norm && !editing.title.trim()) {
                      setEditing((prev) =>
                        prev ? { ...prev, url: norm, title: guessTitleFromUrl(norm) } : null,
                      );
                    }
                  }}
                  placeholder="https://"
                  className={`${INPUT_CLASS} mt-1.5 w-full`}
                />
              </div>

              <div>
                <label htmlFor="lk-title" className="block text-[14px] font-medium text-[var(--text)]">
                  Title
                </label>
                <input
                  id="lk-title"
                  type="text"
                  maxLength={140}
                  value={editing.title}
                  onChange={(e) =>
                    setEditing((prev) => (prev ? { ...prev, title: e.target.value } : null))
                  }
                  placeholder="Auto-suggested from address"
                  className={`${INPUT_CLASS} mt-1.5 w-full`}
                />
              </div>

              <div>
                <label htmlFor="lk-desc" className="block text-[14px] font-medium text-[var(--text)]">
                  Description (optional)
                </label>
                <textarea
                  id="lk-desc"
                  rows={2}
                  maxLength={400}
                  value={editing.description}
                  onChange={(e) =>
                    setEditing((prev) =>
                      prev ? { ...prev, description: e.target.value } : null,
                    )
                  }
                  className={`${INPUT_CLASS} mt-1.5 w-full`}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="lk-cat" className="block text-[14px] font-medium text-[var(--text)]">
                    Category
                  </label>
                  <input
                    id="lk-cat"
                    type="text"
                    list="lk-categories-list"
                    maxLength={80}
                    value={editing.category}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, category: e.target.value } : null,
                      )
                    }
                    placeholder="e.g. Control systems"
                    className={`${INPUT_CLASS} mt-1.5 w-full`}
                  />
                  <datalist id="lk-categories-list">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label htmlFor="lk-tags" className="block text-[14px] font-medium text-[var(--text)]">
                    Tags
                  </label>
                  <input
                    id="lk-tags"
                    type="text"
                    value={editing.tagsInput}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, tagsInput: e.target.value } : null,
                      )
                    }
                    placeholder="comma separated"
                    className={`${INPUT_CLASS} mt-1.5 w-full`}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="del-link-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6 shadow-2xl">
            <h2 id="del-link-title" className="text-[19px] font-bold text-[var(--text)]">
              Delete This Link?
            </h2>
            <p className="mt-2 text-[15px] text-[var(--text-muted)]">
              &ldquo;{confirmDelete.title}&rdquo; will be removed from your saved links.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <Button type="button" variant="secondary" onClick={() => setConfirmDelete(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmDelete}
                className="border border-[var(--danger)] bg-[var(--danger)] text-[var(--text)]"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Share Confirmation Dialog */}
      {confirmShareOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-links-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6 shadow-2xl">
            <h2 id="share-links-title" className="text-[19px] font-bold text-[var(--text)]">
              Share With Other Students?
            </h2>
            <p className="mt-2 text-[15px] text-[var(--text-muted)]">
              {selectedIds.length} link{selectedIds.length > 1 ? "s" : ""} will be posted
              publicly in Resources under &ldquo;Educational links&rdquo; with your name.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setConfirmShareOpen(false)}
              >
                Cancel
              </Button>
              <Button type="button" onClick={handleConfirmBulkShare}>
                Share
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
