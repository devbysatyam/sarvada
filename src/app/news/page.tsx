"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { subscribePublicCollection } from "@/lib/public-firestore";
import { filterAndSortNotices, formatPublicDate, sortNewsItems } from "@/lib/public-content";

interface NewsItem {
  id: string;
  title: string;
  description: string;
  eventDate?: string;
  category: string;
  imageUrl?: string;
  isPinned?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

interface NoticeSummary {
  id: string;
  title: string;
  category: string;
  status?: string;
  date?: unknown;
  createdAt?: unknown;
}

export default function NewsPage() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [notices, setNotices] = useState<NoticeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("story");
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedStory = news.find((n) => n.id === selectedStoryId) || null;

  useEffect(() => {
    const unsubNews = subscribePublicCollection<NewsItem>({
      collectionName: "news",
      resourceKey: "news",
      transform: (rows) => sortNewsItems(rows).slice(0, 24),
      onData: (items) => setNews(items),
      onSettled: () => setLoading(false),
    });

    const unsubNotices = subscribePublicCollection<NoticeSummary>({
      collectionName: "notices",
      resourceKey: "notices",
      transform: (rows) => filterAndSortNotices(rows, "All").slice(0, 4),
      onData: (items) => setNotices(items),
    });

    return () => {
      unsubNews();
      unsubNotices();
    };
  }, []);

  const openStory = useCallback((item: NewsItem) => {
    setSelectedStoryId(item.id);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("story", item.id);
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  const closeStory = useCallback(() => {
    setSelectedStoryId(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.has("story")) {
        url.searchParams.delete("story");
        window.history.replaceState({}, "", url.toString());
      }
    }
  }, []);

  useEffect(() => {
    if (!selectedStory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeStory();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedStory, closeStory]);

  const handleCopyLink = async (story: NewsItem) => {
    if (typeof window === "undefined" || !navigator.clipboard) return;
    const url = new URL(window.location.href);
    url.searchParams.set("story", story.id);
    await navigator.clipboard.writeText(url.toString());
    setCopiedId(story.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <main className="flex-grow">
      {/* Hero Section */}
      <section className="px-margin-mobile md:px-margin-desktop py-20 text-center max-w-4xl mx-auto">
        <span className="font-label-caps text-secondary uppercase tracking-[0.3em] mb-4 block text-[10px] font-bold">Stay Updated</span>
        <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg text-primary mb-6 uppercase tracking-tight">News & Editorial</h1>
        <p className="font-body-lg text-on-surface-variant leading-relaxed">
          The latest updates, academic achievements, and official announcements from the Sarvada Modern School community. Click any story to read in full.
        </p>
      </section>

      {/* Magazine Grid Section */}
      <section className="px-margin-mobile md:px-margin-desktop pb-section-padding">
        {loading ? (
          <div className="py-20 text-center flex flex-col items-center gap-4">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="font-label-caps text-[10px] uppercase tracking-widest text-on-surface-variant">Syncing Editorial...</p>
          </div>
        ) : news.length === 0 ? (
          <div className="max-w-2xl mx-auto py-16 px-8 text-center bg-surface-container-lowest border border-dashed border-surface-variant">
            <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-3">article</span>
            <h2 className="font-headline-sm text-primary uppercase tracking-wider mb-2">No Updates Published Yet</h2>
            <p className="font-body-md text-on-surface-variant">
              School news, events, and announcements will appear here as soon as they are published.
            </p>
          </div>
        ) : (
          <div className="columns-1 md:columns-2 lg:columns-3 gap-10 space-y-10">
            {news.map((item, index) => (
              <article
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => openStory(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openStory(item);
                  }
                }}
                aria-label={`Read full update: ${item.title}`}
                className={`break-inside-avoid bg-surface-container-lowest border border-surface-variant group hover:border-primary hover:shadow-lg transition-all shadow-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary ${index === 0 ? 'md:col-span-2' : ''} overflow-hidden`}
              >
                {item.imageUrl && (
                  <div className="w-full h-48 bg-surface-container overflow-hidden">
                    <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                )}
                <div className="p-8">
                  <div className="flex items-center gap-3 flex-wrap mb-6">
                    {item.isPinned && (
                      <span className="font-label-caps text-[10px] text-primary uppercase tracking-widest border border-primary/30 px-2 py-0.5 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">push_pin</span> Pinned
                      </span>
                    )}
                    <span className="font-label-caps text-[10px] text-secondary uppercase tracking-widest border border-secondary/30 px-2 py-0.5">{item.category}</span>
                    <span className="font-body-sm text-on-surface-variant text-[10px] uppercase tracking-widest">
                      {formatPublicDate(item.createdAt || item.updatedAt)}
                    </span>
                  </div>
                  <h2 className="font-headline-sm text-primary mb-4 group-hover:text-secondary transition-colors uppercase leading-tight">{item.title}</h2>
                  <div className="font-body-md text-on-surface-variant line-clamp-4 leading-relaxed mb-6 rich-content" dangerouslySetInnerHTML={{ __html: item.description }} />
                  <div className="flex items-center justify-between gap-4 pt-4 border-t border-surface-variant/40">
                    {item.eventDate ? (
                      <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-widest">
                        <span className="material-symbols-outlined text-[16px]">calendar_today</span>
                        {item.eventDate}
                      </div>
                    ) : (
                      <span />
                    )}
                    <span className="inline-flex items-center gap-1.5 font-label-caps text-[10px] uppercase tracking-widest text-secondary group-hover:text-primary font-bold transition-colors">
                      Read Full Story
                      <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Circulars & Quick Notices Section */}
      <section className="px-margin-mobile md:px-margin-desktop py-section-padding bg-surface-container-low border-t border-outline-variant/30">
        <div className="max-w-container-max mx-auto grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
          <div className="lg:col-span-4">
            <h2 className="font-display-md text-primary mb-6 uppercase leading-none">Official<br/>Circulars</h2>
            <p className="font-body-md text-on-surface-variant mb-8">Download formal notices and guidelines for parents and students.</p>
            <Link href="/notices" className="inline-flex items-center gap-2 text-secondary font-label-caps uppercase tracking-widest hover:text-primary transition-colors border-b border-secondary hover:border-primary pb-1">
              Notice Archive
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </Link>
          </div>
          <div className="lg:col-span-8 bg-surface-container-lowest border border-surface-variant p-8 shadow-xl">
            {notices.length === 0 ? (
              <p className="font-body-md text-on-surface-variant italic py-6 text-center">
                No official circulars currently posted.
              </p>
            ) : (
              <ul className="divide-y divide-surface-variant">
                {notices.map((notice) => (
                  <li key={notice.id} className="group">
                    <Link href="/notices" className="py-6 flex justify-between items-center gap-4 block">
                      <div>
                        <h4 className="font-headline-sm text-primary group-hover:text-secondary transition-colors">{notice.title}</h4>
                        <p className="font-body-sm text-on-surface-variant uppercase text-[10px] tracking-widest mt-1">{notice.category}</p>
                      </div>
                      <span className="text-on-surface-variant group-hover:text-primary transition-colors">
                        <span className="material-symbols-outlined">visibility</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Full Editorial Reader Modal */}
      {selectedStory && (
        <div
          className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="story-modal-title"
          onClick={closeStory}
        >
          <div
            className="bg-surface-container-lowest border border-surface-variant shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 md:px-8 py-4 border-b border-surface-variant bg-surface-container-low flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                {selectedStory.isPinned && (
                  <span className="font-label-caps text-[10px] text-primary uppercase tracking-widest border border-primary/30 px-2 py-0.5 flex items-center gap-1 bg-white">
                    <span className="material-symbols-outlined text-[12px]">push_pin</span> Pinned
                  </span>
                )}
                <span className="font-label-caps text-[10px] text-secondary uppercase tracking-widest border border-secondary/30 px-2 py-0.5 bg-white">
                  {selectedStory.category}
                </span>
                <span className="font-body-sm text-on-surface-variant text-[11px] uppercase tracking-widest">
                  {formatPublicDate(selectedStory.createdAt || selectedStory.updatedAt)}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyLink(selectedStory)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-surface-variant bg-white hover:border-primary text-xs font-label-caps uppercase tracking-wider text-primary transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">
                    {copiedId === selectedStory.id ? "check" : "share"}
                  </span>
                  {copiedId === selectedStory.id ? "Link Copied" : "Share"}
                </button>
                <button
                  type="button"
                  onClick={closeStory}
                  aria-label="Close update"
                  className="p-1.5 border border-surface-variant bg-white hover:bg-surface-container text-primary transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto p-6 md:p-10 space-y-6">
              <h2
                id="story-modal-title"
                className="font-headline-md md:font-display-sm text-primary uppercase leading-tight"
              >
                {selectedStory.title}
              </h2>

              {selectedStory.eventDate && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-surface-container border border-surface-variant text-primary font-bold text-xs uppercase tracking-widest">
                  <span className="material-symbols-outlined text-[16px] text-secondary">calendar_today</span>
                  {selectedStory.eventDate}
                </div>
              )}

              {selectedStory.imageUrl && (
                <div className="w-full bg-surface-container border border-surface-variant overflow-hidden">
                  <img
                    src={selectedStory.imageUrl}
                    alt={selectedStory.title}
                    className="w-full max-h-[420px] object-contain mx-auto"
                  />
                </div>
              )}

              <div
                className="font-body-md text-on-surface leading-relaxed rich-content space-y-4"
                dangerouslySetInnerHTML={{
                  __html: selectedStory.description || "<p>No additional details provided.</p>",
                }}
              />
            </div>

            {/* Modal Footer */}
            <div className="px-6 md:px-8 py-4 border-t border-surface-variant bg-surface-container-low flex items-center justify-between shrink-0">
              <Link
                href="/admissions"
                className="font-label-caps text-[10px] uppercase tracking-widest text-secondary hover:text-primary font-bold"
              >
                Admissions & Enquiries →
              </Link>
              <button
                type="button"
                onClick={closeStory}
                className="px-6 py-2 bg-primary text-on-primary font-label-caps text-xs uppercase tracking-widest hover:bg-secondary transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
