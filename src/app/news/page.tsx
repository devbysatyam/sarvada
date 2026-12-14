"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { subscribePublicCollection } from "@/lib/public-firestore";
import {
  estimateReadingTimeMinutes,
  filterAndSortNotices,
  formatPublicDate,
  getNewsExcerpt,
  normalizeNewsItem,
  sortNewsItems,
  stripHtmlToText,
  type PublicNewsItem,
  type PublicNoticeItem,
} from "@/lib/public-content";

const CATEGORY_ORDER = [
  "All",
  "School News",
  "Events",
  "Achievements",
  "Workshops",
  "Sports",
  "Cultural",
  "Academic",
  "Announcement",
];

export default function NewsPage() {
  const router = useRouter();
  const [news, setNews] = useState<PublicNewsItem[]>([]);
  const [notices, setNotices] = useState<PublicNoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const legacyStoryId = new URLSearchParams(window.location.search).get("story");
      if (legacyStoryId) {
        router.replace(`/news/${encodeURIComponent(legacyStoryId)}`);
      }
    }
  }, [router]);

  useEffect(() => {
    const unsubNews = subscribePublicCollection<PublicNewsItem>({
      collectionName: "news",
      resourceKey: "news",
      transform: (rows) =>
        sortNewsItems(
          rows.map((r) => normalizeNewsItem(r as unknown as Record<string, unknown>))
        ).slice(0, 30),
      onData: (items) => setNews(items),
      onSettled: () => setLoading(false),
    });

    const unsubNotices = subscribePublicCollection<PublicNoticeItem>({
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

  const availableCategories = useMemo(() => {
    const present = new Set(news.map((n) => n.category).filter(Boolean));
    const ordered = CATEGORY_ORDER.filter((cat) => cat === "All" || present.has(cat));
    for (const cat of present) {
      if (!ordered.includes(cat)) ordered.push(cat);
    }
    return ordered;
  }, [news]);

  const filteredNews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return news.filter((item) => {
      if (activeCategory !== "All" && item.category !== activeCategory) return false;
      if (!q) return true;
      const haystack = [
        item.title,
        item.category,
        item.summary || "",
        item.eventDate || "",
        item.eventVenue || "",
        stripHtmlToText(item.description),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [news, activeCategory, searchQuery]);

  const showFeaturedBanner =
    activeCategory === "All" && !searchQuery.trim() && filteredNews.length > 0;
  const featuredStory = showFeaturedBanner ? filteredNews[0] : null;
  const gridStories = showFeaturedBanner ? filteredNews.slice(1) : filteredNews;

  return (
    <div className="flex-grow">
      {/* Hero Section */}
      <section className="px-margin-mobile md:px-margin-desktop pt-16 pb-12 text-center max-w-4xl mx-auto">
        <span className="font-label-caps text-secondary uppercase tracking-[0.3em] mb-4 block text-[10px] font-bold">
          Stay Updated
        </span>
        <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg text-primary mb-6 uppercase tracking-tight">
          News &amp; Editorial
        </h1>
        <p className="font-body-lg text-on-surface-variant leading-relaxed">
          The latest campus updates, achievements, and official school announcements. Select any story below to open the full article and attachments.
        </p>
      </section>

      {/* Filter & Search Bar */}
      {!loading && news.length > 0 && (
        <section className="px-margin-mobile md:px-margin-desktop mb-12">
          <div className="max-w-container-max mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-y border-surface-variant py-5">
            <div className="flex flex-wrap items-center gap-2">
              {availableCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 font-label-caps text-[10px] uppercase tracking-widest border transition-colors cursor-pointer ${
                    activeCategory === cat
                      ? "bg-primary text-on-primary border-primary font-bold"
                      : "bg-surface-container-lowest text-on-surface-variant border-surface-variant hover:border-primary hover:text-primary"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search updates..."
                aria-label="Search school updates"
                className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-surface-variant focus:border-primary outline-none font-body-sm text-sm"
              />
            </div>
          </div>
        </section>
      )}

      {/* Stories Grid Section */}
      <section className="px-margin-mobile md:px-margin-desktop pb-section-padding">
        <div className="max-w-container-max mx-auto">
          {loading ? (
            <div className="py-20 text-center flex flex-col items-center gap-4">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              <p className="font-label-caps text-[10px] uppercase tracking-widest text-on-surface-variant">
                Syncing Editorial...
              </p>
            </div>
          ) : filteredNews.length === 0 ? (
            <div className="max-w-2xl mx-auto py-16 px-8 text-center bg-surface-container-lowest border border-dashed border-surface-variant">
              <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-3">
                {news.length === 0 ? "article" : "search_off"}
              </span>
              <h2 className="font-headline-sm text-primary uppercase tracking-wider mb-2">
                {news.length === 0 ? "No Updates Published Yet" : "No Matching Stories"}
              </h2>
              <p className="font-body-md text-on-surface-variant mb-6">
                {news.length === 0
                  ? "School news, events, and announcements will appear here as soon as they are published."
                  : "Try clearing the search filter or choosing another category."}
              </p>
              {news.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory("All");
                    setSearchQuery("");
                  }}
                  className="px-6 py-2.5 bg-primary text-on-primary font-label-caps text-xs uppercase tracking-widest hover:bg-secondary transition-colors cursor-pointer"
                >
                  Show All Stories
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-12">
              {/* Featured Lead Story */}
              {featuredStory && (
                <Link
                  href={`/news/${featuredStory.id}`}
                  className="group block bg-surface-container-lowest border border-surface-variant hover:border-primary hover:shadow-xl transition-all shadow-sm overflow-hidden"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    <div className="lg:col-span-5 bg-surface-container relative min-h-[240px] lg:min-h-[340px] overflow-hidden flex items-center justify-center">
                      {featuredStory.imageUrl ? (
                        <img
                          src={featuredStory.imageUrl}
                          alt={featuredStory.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                      ) : (
                        <div className="w-full h-full min-h-[240px] bg-primary text-on-primary p-10 flex flex-col justify-between relative overflow-hidden">
                          <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-on-primary/5" />
                          <span className="font-label-caps text-[10px] uppercase tracking-[0.25em] text-secondary">
                            Featured Update
                          </span>
                          <div>
                            <span className="material-symbols-outlined text-5xl text-secondary/80 mb-3 block">
                              newspaper
                            </span>
                            <p className="font-headline-sm text-on-primary/90 uppercase leading-snug">
                              {featuredStory.category}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-7 p-8 md:p-10 flex flex-col justify-between gap-6">
                      <div>
                        <div className="flex items-center gap-3 flex-wrap mb-5">
                          {featuredStory.isPinned && (
                            <span className="font-label-caps text-[10px] text-primary uppercase tracking-widest border border-primary/30 px-2.5 py-0.5 inline-flex items-center gap-1 bg-surface-container-low">
                              <span className="material-symbols-outlined text-[12px]">push_pin</span>
                              Pinned
                            </span>
                          )}
                          <span className="font-label-caps text-[10px] text-secondary uppercase tracking-widest border border-secondary/30 px-2.5 py-0.5 font-bold">
                            {featuredStory.category}
                          </span>
                          <span className="font-body-sm text-on-surface-variant text-xs">
                            {formatPublicDate(featuredStory.createdAt || featuredStory.updatedAt)}
                          </span>
                          <span className="font-body-sm text-on-surface-variant/80 text-xs">
                            · {estimateReadingTimeMinutes(featuredStory.description)} min read
                          </span>
                        </div>

                        <h2 className="font-headline-md text-headline-md md:text-headline-lg text-primary mb-4 group-hover:text-secondary transition-colors uppercase leading-tight">
                          {featuredStory.title}
                        </h2>

                        <p className="font-body-lg text-on-surface-variant leading-relaxed line-clamp-4">
                          {getNewsExcerpt(featuredStory, 260)}
                        </p>
                      </div>

                      <div className="pt-5 border-t border-surface-variant/60 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-4 text-xs text-primary font-medium">
                          {featuredStory.eventDate && (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[16px] text-secondary">
                                calendar_today
                              </span>
                              {featuredStory.eventDate}
                            </span>
                          )}
                          {featuredStory.eventVenue && (
                            <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                              <span className="material-symbols-outlined text-[16px] text-secondary">
                                location_on
                              </span>
                              {featuredStory.eventVenue}
                            </span>
                          )}
                        </div>

                        <span className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary font-label-caps text-[11px] uppercase tracking-widest group-hover:bg-secondary transition-colors">
                          <span>Read Full Story</span>
                          <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">
                            arrow_forward
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              )}

              {/* Regular Responsive Grid Cards */}
              {gridStories.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {gridStories.map((item) => (
                    <Link
                      key={item.id}
                      href={`/news/${item.id}`}
                      className="group flex flex-col bg-surface-container-lowest border border-surface-variant hover:border-primary hover:shadow-lg transition-all shadow-sm overflow-hidden"
                    >
                      {item.imageUrl && (
                        <div className="w-full h-52 bg-surface-container overflow-hidden">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                      )}

                      <div className="p-7 flex-1 flex flex-col justify-between gap-6">
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap mb-4">
                            {item.isPinned && (
                              <span className="font-label-caps text-[9px] text-primary uppercase tracking-widest border border-primary/30 px-2 py-0.5 inline-flex items-center gap-1">
                                <span className="material-symbols-outlined text-[12px]">push_pin</span>
                                Pinned
                              </span>
                            )}
                            <span className="font-label-caps text-[10px] text-secondary uppercase tracking-widest border border-secondary/30 px-2 py-0.5 font-bold">
                              {item.category}
                            </span>
                            <span className="font-body-sm text-on-surface-variant text-xs">
                              {formatPublicDate(item.createdAt || item.updatedAt)}
                            </span>
                          </div>

                          <h2 className="font-headline-sm text-primary mb-3 group-hover:text-secondary transition-colors uppercase leading-snug">
                            {item.title}
                          </h2>

                          <p className="font-body-md text-on-surface-variant line-clamp-3 leading-relaxed">
                            {getNewsExcerpt(item, 175)}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-surface-variant/40 flex items-center justify-between gap-3">
                          {item.eventDate ? (
                            <span className="inline-flex items-center gap-1.5 text-primary font-bold text-xs uppercase tracking-wider">
                              <span className="material-symbols-outlined text-[15px] text-secondary">
                                calendar_today
                              </span>
                              {item.eventDate}
                            </span>
                          ) : (
                            <span className="text-xs text-on-surface-variant">
                              {estimateReadingTimeMinutes(item.description)} min read
                            </span>
                          )}

                          <span className="inline-flex items-center gap-1.5 font-label-caps text-[10px] uppercase tracking-widest text-secondary group-hover:text-primary font-bold transition-colors">
                            Read Full Story
                            <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">
                              arrow_forward
                            </span>
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Circulars & Quick Notices Section */}
      <section className="px-margin-mobile md:px-margin-desktop py-section-padding bg-surface-container-low border-t border-outline-variant/30">
        <div className="max-w-container-max mx-auto grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
          <div className="lg:col-span-4">
            <h2 className="font-display-md text-primary mb-6 uppercase leading-none">
              Official<br />Circulars
            </h2>
            <p className="font-body-md text-on-surface-variant mb-8">
              Open formal circulars, schedules, and parent guidelines from the school office.
            </p>
            <Link
              href="/notices"
              className="inline-flex items-center gap-2 text-secondary font-label-caps uppercase tracking-widest hover:text-primary transition-colors border-b border-secondary hover:border-primary pb-1"
            >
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
                    <Link
                      href={`/notices?notice=${encodeURIComponent(notice.id)}`}
                      className="py-6 flex justify-between items-center gap-4"
                    >
                      <div>
                        <h4 className="font-headline-sm text-primary group-hover:text-secondary transition-colors">
                          {notice.title}
                        </h4>
                        <p className="font-body-sm text-on-surface-variant uppercase text-[10px] tracking-widest mt-1">
                          {notice.category} · {formatPublicDate(notice.date || notice.createdAt)}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-on-surface-variant group-hover:text-primary transition-colors font-label-caps text-[10px] uppercase tracking-wider shrink-0">
                        <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                        <span className="hidden sm:inline">View</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
