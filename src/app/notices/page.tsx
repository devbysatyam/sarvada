"use client";

import { useState, useEffect } from "react";
import { subscribePublicCollection } from "@/lib/public-firestore";
import {
  filterAndSortNotices,
  formatPublicDate,
  sanitizePublicUrl,
  type PublicNoticeItem,
} from "@/lib/public-content";

export default function NoticesPage() {
  const [allNotices, setAllNotices] = useState<PublicNoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [expandedId, setExpandedId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("notice");
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    return subscribePublicCollection<PublicNoticeItem>({
      collectionName: "notices",
      resourceKey: "notices",
      transform: (rows) => filterAndSortNotices(rows, "All"),
      onData: (data) => setAllNotices(data),
      onSettled: () => setLoading(false),
    });
  }, []);

  useEffect(() => {
    if (!loading && expandedId && typeof document !== "undefined") {
      const el = document.getElementById(`notice-${expandedId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [loading, expandedId]);

  const notices =
    activeCategory === "All"
      ? allNotices
      : allNotices.filter((n) => n.category === activeCategory);

  const categories = ["All", "Admissions", "Examinations", "General", "Events", "Urgent"];

  const toggleExpanded = (id: string) => {
    const nextId = expandedId === id ? null : id;
    setExpandedId(nextId);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextId) {
        url.searchParams.set("notice", nextId);
      } else {
        url.searchParams.delete("notice");
      }
      window.history.replaceState({}, "", url.toString());
    }
  };

  const handleCopyLink = async (id: string) => {
    if (typeof window === "undefined" || !navigator.clipboard) return;
    const url = new URL(window.location.href);
    url.searchParams.set("notice", id);
    await navigator.clipboard.writeText(url.toString());
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-container-max mx-auto md:px-margin-desktop px-margin-mobile py-section-padding">
      {/* Header Section */}
      <header className="mb-20 md:mb-24 grid grid-cols-1 md:grid-cols-12 gap-gutter print:hidden">
        <div className="md:col-span-8 md:col-start-3 text-center">
          <h1 className="font-display-lg-mobile md:font-display-lg text-display-lg-mobile md:text-display-lg text-primary mb-6 uppercase">
            Notice Board &amp; Circulars
          </h1>
          <p className="font-body-lg text-on-surface-variant max-w-2xl mx-auto">
            Stay updated with official institutional announcements and academic schedules directly from the management office. Click any circular to view full details.
          </p>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter">
        {/* Filters Sidebar */}
        <aside className="md:col-span-3 mb-12 md:mb-0 print:hidden">
          <div className="sticky top-32">
            <h3 className="font-label-caps text-label-caps uppercase text-on-surface-variant mb-8 tracking-widest border-b pb-4">
              Categories
            </h3>
            <ul className="space-y-4 font-body-md">
              {categories.map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`w-full text-left transition-all flex justify-between items-center group uppercase tracking-widest text-xs font-bold cursor-pointer ${
                      activeCategory === cat
                        ? "text-primary"
                        : "text-on-surface-variant hover:text-primary"
                    }`}
                  >
                    <span>{cat === "All" ? "All Circulars" : cat}</span>
                    <span
                      className={`material-symbols-outlined text-secondary transition-opacity ${
                        activeCategory === cat
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      arrow_right_alt
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Notices List */}
        <div className="md:col-span-8 md:col-start-5">
          <div className="bg-surface-container-lowest p-8 md:p-12 border border-surface-variant shadow-sm min-h-[400px]">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full py-20 gap-4">
                <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                <p className="font-label-caps text-xs text-on-surface-variant uppercase tracking-widest">
                  Synchronizing Circulars...
                </p>
              </div>
            ) : notices.length === 0 ? (
              <div className="text-center py-20">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-4">
                  info
                </span>
                <p className="font-body-lg text-on-surface-variant italic">
                  No circulars currently available in this category.
                </p>
              </div>
            ) : (
              notices.map((notice) => {
                const isExpanded = expandedId === notice.id;
                const safeAttachment = sanitizePublicUrl(
                  notice.fileUrl || notice.attachmentUrl
                );

                return (
                  <article
                    key={notice.id}
                    id={`notice-${notice.id}`}
                    className={`group pb-10 mb-10 border-b border-surface-variant last:border-b-0 last:pb-0 last:mb-0 ${
                      isExpanded ? "bg-surface-container-low/40 p-6 -mx-6" : ""
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-4 mb-4 flex-wrap">
                          <span
                            className={`font-label-caps text-[10px] uppercase border px-3 py-1 ${
                              notice.category === "Urgent"
                                ? "border-error text-error bg-error-container/20"
                                : "border-surface-variant text-secondary"
                            }`}
                          >
                            {notice.category}
                          </span>
                          <time className="font-body-sm text-on-surface-variant text-xs uppercase tracking-wider">
                            {formatPublicDate(
                              notice.date || notice.createdAt,
                              { month: "long", day: "numeric", year: "numeric" },
                              "Recently Added"
                            )}
                          </time>
                        </div>

                        <h2
                          className="font-headline-sm text-primary mb-3 hover:text-secondary transition-colors cursor-pointer leading-snug"
                          onClick={() => toggleExpanded(notice.id)}
                        >
                          {notice.title}
                        </h2>

                        {notice.description && (
                          <div className="mt-2">
                            <div
                              className={`font-body-md text-on-surface-variant rich-content ${
                                isExpanded ? "" : "line-clamp-2"
                              }`}
                              dangerouslySetInnerHTML={{ __html: notice.description }}
                            />
                            <button
                              type="button"
                              onClick={() => toggleExpanded(notice.id)}
                              className="text-secondary font-label-caps text-[10px] uppercase tracking-widest mt-3 hover:text-primary transition-colors font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>{isExpanded ? "Show Less" : "Read Full Circular"}</span>
                              <span className="material-symbols-outlined text-[15px]">
                                {isExpanded ? "expand_less" : "expand_more"}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="shrink-0 flex items-center gap-2 mt-2 md:mt-0 print:hidden">
                        {safeAttachment && (
                          <a
                            href={safeAttachment}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Download Attached Circular"
                            className="flex items-center justify-center w-11 h-11 border border-surface-variant text-primary hover:border-secondary hover:text-secondary hover:bg-secondary/5 transition-all"
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              download
                            </span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopyLink(notice.id)}
                          title="Copy link to this circular"
                          className="flex items-center justify-center w-11 h-11 border border-surface-variant text-primary hover:border-secondary hover:text-secondary hover:bg-secondary/5 transition-all cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[19px]">
                            {copiedId === notice.id ? "check" : "share"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isExpanded) setExpandedId(notice.id);
                            setTimeout(() => window.print(), 100);
                          }}
                          title="Print / Save circular as PDF"
                          className="flex items-center justify-center w-11 h-11 border border-surface-variant text-primary hover:border-secondary hover:text-secondary hover:bg-secondary/5 transition-all cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            print
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
