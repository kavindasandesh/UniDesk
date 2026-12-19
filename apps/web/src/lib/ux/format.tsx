import type { ReactNode } from "react";

export const CURRENCIES = [
  "LKR",
  "USD",
  "EUR",
  "GBP",
  "INR",
  "AUD",
  "CAD",
  "SGD",
  "MYR",
  "AED",
  "JPY",
] as const;

export const COUNTRIES = [
  "Sri Lanka",
  "India",
  "Pakistan",
  "Bangladesh",
  "Nepal",
  "Maldives",
  "United Kingdom",
  "United States",
  "Canada",
  "Australia",
  "New Zealand",
  "Singapore",
  "Malaysia",
  "Japan",
  "United Arab Emirates",
  "Germany",
  "Other",
] as const;

export const FACULTIES_CATALOG = [
  "Engineering",
  "Medicine",
  "Dental Sciences",
  "Allied Health Sciences",
  "Science",
  "Applied Sciences",
  "Technology",
  "Computing",
  "Information Technology",
  "Management Studies and Commerce",
  "Management and Finance",
  "Arts",
  "Humanities and Social Sciences",
  "Law",
  "Agriculture",
  "Veterinary Medicine and Animal Science",
  "Architecture",
  "Indigenous Medicine",
  "Fisheries and Ocean Sciences",
  "Geomatics",
  "Visual and Performing Arts",
  "Education",
  "Graduate Studies",
  "Other",
] as const;

export const RESOURCE_CATEGORIES = [
  "Lecture notes",
  "Past examination papers",
  "Model papers",
  "Study guides",
  "E-books (sharing permitted)",
  "Research papers",
  "Tutorials",
  "Engineering drawings",
  "CAD files",
  "Project documentation",
  "Educational links",
  "Other learning resources",
] as const;

export const COMPONENT_CATEGORIES = [
  "Arduino boards",
  "ESP32 boards",
  "Raspberry Pi boards",
  "Sensors",
  "Electronic components",
  "Motors and actuators",
  "Robotics components",
  "Mechanical tools",
  "Scientific calculators",
  "Laboratory equipment",
  "Engineering kits",
  "Other educational equipment",
] as const;

export const UNIVERSITY_NEWS_CATEGORIES = [
  "University announcements",
  "Faculty announcements",
  "Department news",
  "Exam timetables and results",
  "Mahapola and bursary updates",
  "Convocation",
  "University events",
  "Student competitions",
  "Club and society news",
  "Scholarship opportunities",
  "Academic calendar updates",
] as const;

export const EDUCATIONAL_CATEGORIES = [
  "Engineering and technology",
  "Science and mathematics",
  "Computing and AI",
  "Business and entrepreneurship",
  "Research and innovation",
  "Technical tutorials",
  "Educational articles",
  "Industry updates",
] as const;

export const COMMUNITY_POST_TAGS = [
  "General",
  "Question",
  "Event",
  "Lost & found",
  "Announcement",
  "Study group",
] as const;

export const CAREER_FIELDS = [
  "Mechanical engineering",
  "Electrical and electronic engineering",
  "Civil engineering",
  "Chemical and process engineering",
  "Computer science and software",
  "Data science and AI",
  "Apparel and textile",
  "Banking and finance",
  "Accounting and audit",
  "Telecommunication",
  "Manufacturing and FMCG",
  "Construction",
  "Tourism and hospitality",
  "Healthcare and pharmaceuticals",
  "Marketing and media",
  "Business and management",
  "Government and public sector",
  "General",
] as const;

export const STUDENT_INTERESTS = [
  "Robotics",
  "Embedded systems",
  "AI and machine learning",
  "Web development",
  "Mechanical design",
  "Renewable energy",
  "Data science",
  "Entrepreneurship",
  "Research",
  "Manufacturing",
  "Structures",
  "Finance",
  "Electronics",
  "Product design",
] as const;

export function formatMoney(amount: number, currency = "LKR"): string {
  return `${currency} ${Number(amount || 0).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })}`;
}

export function timeAgo(input: Date | string | number): string {
  const ts = typeof input === "number" ? input : new Date(input).getTime();
  if (!Number.isFinite(ts)) return "";
  const sec = Math.max(0, (Date.now() - ts) / 1000);
  if (sec < 60) return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)} min ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} h ago`;
  if (sec < 86400 * 7) return `${Math.floor(sec / 86400)} d ago`;
  return new Date(ts).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

export function estimateReadingMinutes(text: string): number {
  const count = String(text ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(count / 200));
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-[var(--text)]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[13px] text-[var(--accent)]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(token);
      if (linkMatch) {
        parts.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--accent)] underline"
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function SafeMarkdown({ source }: { source: string }) {
  const lines = String(source ?? "").replace(/\r/g, "").split("\n");
  const elements: ReactNode[] = [];
  let listItems: ReactNode[] = [];
  let codeLines: string[] | null = null;

  const flushList = (idx: number) => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`ul-${idx}`} className="list-disc space-y-1.5 pl-5 text-[16px] text-[var(--text)]">
          {listItems}
        </ul>,
      );
      listItems = [];
    }
  };

  lines.forEach((line, idx) => {
    if (line.trim().startsWith("```")) {
      if (codeLines !== null) {
        elements.push(
          <pre
            key={`pre-${idx}`}
            className="overflow-x-auto rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-[13px] text-[var(--text)]"
          >
            <code>{codeLines.join("\n")}</code>
          </pre>,
        );
        codeLines = null;
      } else {
        flushList(idx);
        codeLines = [];
      }
      return;
    }

    if (codeLines !== null) {
      codeLines.push(line);
      return;
    }

    const hMatch = /^(#{1,3})\s+(.*)/.exec(line);
    if (hMatch) {
      flushList(idx);
      const level = hMatch[1]!.length;
      const cls =
        level === 1
          ? "text-[22px] font-bold text-[var(--text)]"
          : level === 2
            ? "text-[18px] font-semibold text-[var(--text)]"
            : "text-[16px] font-semibold text-[var(--text)]";
      elements.push(
        <h3 key={`h-${idx}`} className={cls}>
          {renderInlineMarkdown(hMatch[2]!)}
        </h3>,
      );
      return;
    }

    const liMatch = /^\s*[-*]\s+(.*)/.exec(line);
    if (liMatch) {
      listItems.push(<li key={`li-${idx}`}>{renderInlineMarkdown(liMatch[1]!)}</li>);
      return;
    }

    if (!line.trim()) {
      flushList(idx);
      return;
    }

    flushList(idx);
    elements.push(
      <p key={`p-${idx}`} className="text-[16px] leading-relaxed text-[var(--text)]">
        {renderInlineMarkdown(line)}
      </p>,
    );
  });

  flushList(lines.length);
  if (codeLines !== null) {
    elements.push(
      <pre
        key="pre-end"
        className="overflow-x-auto rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-[13px] text-[var(--text)]"
      >
        <code>{(codeLines as string[]).join("\n")}</code>
      </pre>,
    );
  }

  return <div className="space-y-3">{elements}</div>;
}
