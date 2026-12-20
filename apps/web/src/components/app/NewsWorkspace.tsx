"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { PageHeroBanner } from "@/components/app/PageHeroBanner";
import { FormError } from "@unidesk/ui/FormError";
import {
  addNewsCommentAction,
  createNewsPostAction,
  deleteNewsCommentAction,
  toggleNewsBookmarkAction,
  toggleNewsLikeAction,
} from "@/lib/news/actions";
import { estimateReadingMinutes, timeAgo } from "@/lib/ux/format";
import { useWorkspaceUx } from "@/components/app/WorkspaceUxProvider";

const NEWS_CATEGORIES = [
  "Campus News",
  "Tech & AI",
  "Study Tips",
  "Clubs",
  "Announcement",
] as const;

export interface NewsPostItem {
  id: string;
  title: string;
  section?: string;
  category: string;
  university: string;
  summary?: string;
  body: string;
  featured?: boolean;
  likesCount: number;
  createdAt: Date | string;
  authorName: string | null;
  likedByMe: boolean;
  bookmarkedByMe?: boolean;
  isAuthor?: boolean;
  comments: Array<{
    id: string;
    body: string;
    authorName: string | null;
    canDelete: boolean;
  }>;
}

const SECTION_TABS = [
  { id: "news", label: "University News" },
  { id: "community", label: "Community" },
  { id: "edu", label: "Educational Content" },
  { id: "bookmarks", label: "Bookmarks" },
  { id: "mine", label: "My Submissions" },
] as const;

export function NewsWorkspace({ initialPosts }: { initialPosts: NewsPostItem[] }) {
  const router = useRouter();
  const { openReportModal, toast } = useWorkspaceUx();
  const [activeSection, setActiveSection] = useState<
    "all" | "news" | "community" | "edu" | "bookmarks" | "mine"
  >("all");
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [section, setSection] = useState<"news" | "community" | "edu">("news");
  const [category, setCategory] = useState<string>("Campus News");
  const [university, setUniversity] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const visiblePosts = useMemo(() => {
    if (activeSection === "all") return initialPosts;
    if (activeSection === "bookmarks") return initialPosts.filter((p) => p.bookmarkedByMe);
    if (activeSection === "mine") return initialPosts.filter((p) => p.isAuthor);
    return initialPosts.filter((p) => (p.section ?? "news") === activeSection);
  }, [initialPosts, activeSection]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createNewsPostAction({
      title,
      section,
      category,
      university,
      summary,
      body,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setShowCreate(false);
    setTitle("");
    setSummary("");
    setBody("");
    toast("Post published.", "info");
    router.refresh();
  };

  const handleBookmark = async (postId: string) => {
    setError(null);
    const res = await toggleNewsBookmarkAction(postId);
    if (!res.ok) setError(res.error);
    else {
      toast(res.bookmarked ? "Saved to Bookmarks" : "Removed from Bookmarks", "info");
      router.refresh();
    }
  };

  const handleLike = async (postId: string) => {
    setError(null);
    const res = await toggleNewsLikeAction(postId);
    if (!res.ok) setError(res.error);
    else router.refresh();
  };

  const handleComment = async (postId: string) => {
    const draft = commentDrafts[postId]?.trim() ?? "";
    if (!draft) return;
    setBusy(true);
    setError(null);
    const res = await addNewsCommentAction({ postId, body: draft });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    router.refresh();
  };

  const handleDeleteComment = async (commentId: string) => {
    setBusy(true);
    setError(null);
    const res = await deleteNewsCommentAction(commentId);
    setBusy(false);
    if (!res.ok) setError(res.error);
    else router.refresh();
  };

  return (
    <div className="space-y-6">
      <PageHeroBanner
        image="/images/alumni-talk.jpg"
        kicker="University announcements · community · educational guides"
        titlePrefix="Uni"
        titleBold="News"
        subtitle="Share campus updates, study notes, and club announcements."
        actions={
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex h-[46px] items-center rounded-full bg-[var(--accent-fill)] px-5 text-[13.5px] font-bold text-[var(--on-accent-fill)] transition-[filter] hover:brightness-95"
          >
            {showCreate ? "Close" : "+ New Post"}
          </button>
        }
      />

      <FormError message={error} />

      <div role="tablist" aria-label="News sections" className="flex flex-wrap gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === "all"}
          onClick={() => setActiveSection("all")}
          className={`h-[42px] cursor-pointer rounded-full px-4 text-[13px] font-semibold transition-colors ${
            activeSection === "all"
              ? "bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
              : "bg-[var(--soft)] text-[var(--text)] hover:bg-[var(--surface-hover)]"
          }`}
        >
          All ({initialPosts.length})
        </button>
        {SECTION_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeSection === tab.id}
            onClick={() => setActiveSection(tab.id)}
            className={`min-h-[44px] rounded-[8px] border px-3 text-[13px] font-medium ${
              activeSection === tab.id
                ? "border-[var(--accent)] bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {showCreate && (
        <Card>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Headline"
                required
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
              />
              <select
                value={section}
                onChange={(e) =>
                  setSection(e.target.value as "news" | "community" | "edu")
                }
                aria-label="News section"
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
              >
                <option value="news">University News</option>
                <option value="community">Community</option>
                <option value="edu">Educational Content</option>
              </select>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
              >
                {NEWS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <input
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Short summary (optional)"
              className="min-h-[44px] w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <input
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="University (optional)"
              className="min-h-[44px] w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your update..."
              rows={4}
              required
              className="w-full rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3 text-[15px] text-[var(--text)]"
            />
            <Button type="submit" loading={busy}>
              Publish Post
            </Button>
          </form>
        </Card>
      )}

      {visiblePosts.length === 0 ? (
        <Card>
          <p className="text-[15px] text-[var(--text-muted)]">
            {activeSection === "bookmarks"
              ? "No bookmarked posts yet. Tap Save on any article to keep it here."
              : "No posts yet. Start the conversation with your first campus update."}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((post) => (
            <Card key={post.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[12px] text-[var(--accent)]">
                    {post.category}
                  </span>
                  <span className="font-mono text-[12px] text-[var(--text-muted)]">
                    {estimateReadingMinutes(post.body)} min read
                  </span>
                </div>
                <span className="font-mono text-[12px] text-[var(--text-muted)]">
                  {post.authorName ?? "Student"}
                  {post.university ? ` · ${post.university}` : ""} ·{" "}
                  {timeAgo(post.createdAt)}
                </span>
              </div>

              <h2 className="text-[20px] font-semibold text-[var(--text)]">
                {post.title}
              </h2>
              {post.summary && (
                <p className="text-[14px] font-medium text-[var(--text)]">
                  {post.summary}
                </p>
              )}
              <p className="prose-measure whitespace-pre-wrap text-[15px] text-[var(--text-muted)]">
                {post.body}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  type="button"
                  variant={post.likedByMe ? "primary" : "secondary"}
                  onClick={() => handleLike(post.id)}
                >
                  ♥ {post.likesCount}
                </Button>
                <Button
                  type="button"
                  variant={post.bookmarkedByMe ? "primary" : "ghost"}
                  onClick={() => handleBookmark(post.id)}
                >
                  {post.bookmarkedByMe ? "Saved" : "Save"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    openReportModal({
                      targetType: post.section === "community" ? "post" : "article",
                      targetId: post.id,
                      targetTitle: post.title,
                    })
                  }
                >
                  Report
                </Button>
                <span className="font-mono text-[13px] text-[var(--text-muted)]">
                  {post.comments.length} comment{post.comments.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                {post.comments.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-[8px] bg-[var(--surface-2)] px-3 py-2 text-[14px]"
                  >
                    <div>
                      <span className="font-semibold text-[var(--text)]">
                        {c.authorName ?? "Student"}:{" "}
                      </span>
                      <span className="text-[var(--text-muted)]">{c.body}</span>
                    </div>
                    {c.canDelete && (
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => handleDeleteComment(c.id)}
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    value={commentDrafts[post.id] ?? ""}
                    onChange={(e) =>
                      setCommentDrafts((prev) => ({
                        ...prev,
                        [post.id]: e.target.value,
                      }))
                    }
                    placeholder="Write a comment..."
                    className="min-h-[44px] flex-1 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => handleComment(post.id)}
                  >
                    Reply
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
