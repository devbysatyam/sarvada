export const PUBLIC_RESOURCE_KEYS = [
  "news",
  "notices",
  "gallery",
  "staff",
  "results",
  "compliance",
  "timetables",
  "settings_admissions",
] as const;

export type PublicResourceKey = (typeof PUBLIC_RESOURCE_KEYS)[number];

export interface PublicAdmissionSettings {
  session?: string;
  ageCriteria?: string;
  deadline?: string;
  spotlightText?: string;
  isActive?: boolean;
}

export interface PublicNewsItem {
  id: string;
  title: string;
  description: string;
  summary?: string;
  eventDate?: string;
  eventTime?: string;
  eventVenue?: string;
  category: string;
  imageUrl?: string;
  attachmentUrl?: string;
  attachmentLabel?: string;
  isPinned?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicNoticeItem {
  id: string;
  title: string;
  category: string;
  date?: unknown;
  status?: string;
  description?: string;
  fileUrl?: string;
  attachmentUrl?: string;
  createdAt?: unknown;
}

/**
 * Allows only safe http(s) or root-relative URLs in public rendered links/images.
 */
export function sanitizePublicUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return "";
  }
  return "";
}

/**
 * Strips HTML tags and decodes common entities into clean single-spaced plain text
 * for card excerpts, search matching, and SEO descriptions.
 */
export function stripHtmlToText(html: unknown): string {
  if (typeof html !== "string" || !html.trim()) return "";
  const withSpaces = html
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/blockquote|\/tr)\b[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, " ");
  const decoded = withSpaces
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
  return decoded.replace(/\s+/g, " ").trim();
}

/**
 * Returns a clean truncated plain-text excerpt from summary or HTML description.
 */
export function getNewsExcerpt(
  item: { summary?: string; description?: string },
  maxLength = 175
): string {
  const base = stripHtmlToText(item.summary) || stripHtmlToText(item.description);
  if (!base) return "Click to read full announcement and event details.";
  if (base.length <= maxLength) return base;
  return base.slice(0, maxLength).replace(/\s+\S*$/, "") + "...";
}

/**
 * Estimates read time in minutes from rich HTML body text.
 */
export function estimateReadingTimeMinutes(htmlOrText: unknown): number {
  const plain = stripHtmlToText(htmlOrText);
  if (!plain) return 1;
  const words = plain.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

/**
 * Normalizes a raw Firestore news record into a consistent PublicNewsItem.
 */
export function normalizeNewsItem(raw: Record<string, unknown>): PublicNewsItem {
  return {
    id: String(raw.id || ""),
    title: typeof raw.title === "string" ? raw.title.trim() || "School Update" : "School Update",
    description: typeof raw.description === "string" ? raw.description : "",
    summary: typeof raw.summary === "string" ? raw.summary.trim() : "",
    eventDate: typeof raw.eventDate === "string" ? raw.eventDate.trim() : "",
    eventTime: typeof raw.eventTime === "string" ? raw.eventTime.trim() : "",
    eventVenue: typeof raw.eventVenue === "string" ? raw.eventVenue.trim() : "",
    category:
      typeof raw.category === "string" && raw.category.trim()
        ? raw.category.trim()
        : "School News",
    imageUrl: sanitizePublicUrl(raw.imageUrl),
    attachmentUrl: sanitizePublicUrl(raw.attachmentUrl),
    attachmentLabel:
      typeof raw.attachmentLabel === "string" ? raw.attachmentLabel.trim() : "",
    isPinned: Boolean(raw.isPinned),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

/**
 * Converts Firestore Timestamps, serialized { seconds } objects, Date instances,
 * or ISO date strings into epoch milliseconds for consistent sorting/formatting.
 */
export function toEpochMs(value: unknown): number {
  if (!value) return 0;
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isNaN(ms) ? 0 : ms;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === "string") {
    const ms = Date.parse(value);
    return Number.isNaN(ms) ? 0 : ms;
  }
  if (typeof value === "object") {
    const obj = value as {
      toMillis?: () => number;
      toDate?: () => Date;
      seconds?: number;
      _seconds?: number;
    };
    if (typeof obj.toMillis === "function") {
      return obj.toMillis();
    }
    if (typeof obj.toDate === "function") {
      return obj.toDate().getTime();
    }
    const secs = typeof obj.seconds === "number" ? obj.seconds : obj._seconds;
    if (typeof secs === "number") {
      return secs * 1000;
    }
  }
  return 0;
}

/**
 * Formats Firestore Timestamp or REST ISO string into a readable locale date string.
 */
export function formatPublicDate(
  value: unknown,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
  fallback = "Recently"
): string {
  const ms = toEpochMs(value);
  if (!ms) return fallback;
  return new Date(ms).toLocaleDateString("en-US", options);
}

export function sortByTimestampDesc<T extends object>(
  items: T[],
  field: keyof T | string
): T[] {
  return [...items].sort((a, b) => {
    const recA = a as Record<string, unknown>;
    const recB = b as Record<string, unknown>;
    return toEpochMs(recB?.[field as string]) - toEpochMs(recA?.[field as string]);
  });
}

export function sortByTimestampAsc<T extends object>(
  items: T[],
  field: keyof T | string
): T[] {
  return [...items].sort((a, b) => {
    const recA = a as Record<string, unknown>;
    const recB = b as Record<string, unknown>;
    const diff = toEpochMs(recA?.[field as string]) - toEpochMs(recB?.[field as string]);
    if (diff !== 0) return diff;
    return String(recA?.id || "").localeCompare(String(recB?.id || ""));
  });
}

/**
 * Sorts published news/updates with pinned stories first, then newest createdAt/updatedAt.
 */
export function sortNewsItems<
  T extends { isPinned?: boolean; createdAt?: unknown; updatedAt?: unknown },
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const pinDiff = Number(Boolean(b?.isPinned)) - Number(Boolean(a?.isPinned));
    if (pinDiff !== 0) return pinDiff;
    const timeB = toEpochMs(b?.createdAt) || toEpochMs(b?.updatedAt);
    const timeA = toEpochMs(a?.createdAt) || toEpochMs(a?.updatedAt);
    return timeB - timeA;
  });
}

/**
 * Keeps only Live notices (hiding Drafts) and optionally filters by category, newest first.
 */
export function filterAndSortNotices<
  T extends {
    status?: string;
    category?: string;
    date?: unknown;
    createdAt?: unknown;
  },
>(items: T[], category = "All"): T[] {
  return [...items]
    .filter((item) => item?.status === "Live")
    .filter((item) => category === "All" || item?.category === category)
    .sort((a, b) => {
      const timeB = toEpochMs(b?.date) || toEpochMs(b?.createdAt);
      const timeA = toEpochMs(a?.date) || toEpochMs(a?.createdAt);
      return timeB - timeA;
    });
}

/**
 * Projects only safe public admission settings fields so private settings never leak.
 */
export function projectPublicAdmissionSettings(
  raw: Record<string, unknown> | null | undefined
): PublicAdmissionSettings | null {
  if (!raw || typeof raw !== "object") return null;
  const projected: PublicAdmissionSettings = {};
  if (typeof raw.session === "string") projected.session = raw.session;
  if (typeof raw.ageCriteria === "string") projected.ageCriteria = raw.ageCriteria;
  if (typeof raw.deadline === "string") projected.deadline = raw.deadline;
  if (typeof raw.spotlightText === "string") projected.spotlightText = raw.spotlightText;
  if (typeof raw.isActive === "boolean") projected.isActive = raw.isActive;
  return Object.keys(projected).length > 0 ? projected : null;
}

export function isValidPublicResourceKey(value: string): value is PublicResourceKey {
  return (PUBLIC_RESOURCE_KEYS as readonly string[]).includes(value);
}
