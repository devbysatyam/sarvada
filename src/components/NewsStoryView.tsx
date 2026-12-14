"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  estimateReadingTimeMinutes,
  formatPublicDate,
  getNewsExcerpt,
  normalizeNewsItem,
  sortNewsItems,
  type PublicNewsItem,
} from "@/lib/public-content";
import { fetchPublicResources } from "@/lib/public-firestore";

interface NewsStoryViewProps {
  storyId: string;
  initialStory: PublicNewsItem | null;
  initialPrev: PublicNewsItem | null;
  initialNext: PublicNewsItem | null;
  initialRelated: PublicNewsItem[];
}

export default function NewsStoryView({
  storyId,
  initialStory,
  initialPrev,
  initialNext,
  initialRelated,
}: NewsStoryViewProps) {
  const [story, setStory] = useState<PublicNewsItem | null>(initialStory);
  const [prevStory, setPrevStory] = useState<PublicNewsItem | null>(initialPrev);
  const [nextStory, setNextStory] = useState<PublicNewsItem | null>(initialNext);
  const [relatedStories, setRelatedStories] = useState<PublicNewsItem[]>(initialRelated);
  const [resolving, setResolving] = useState(!initialStory);
  const [copied, setCopied] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (initialStory) return;
    let active = true;

    fetchPublicResources(["news"])
      .then((res) => {
        if (!active || !Array.isArray(res?.news)) return;
        const normalized = sortNewsItems(
          (res.news as Record<string, unknown>[]).map((r) => normalizeNewsItem(r))
        );
        const idx = normalized.findIndex((item) => item.id === storyId);
        if (idx !== -1) {
          setStory(normalized[idx]);
          setPrevStory(idx > 0 ? normalized[idx - 1] : null);
          setNextStory(idx < normalized.length - 1 ? normalized[idx + 1] : null);
          setRelatedStories(
            normalized.filter((item) => item.id !== storyId).slice(0, 3)
          );
        }
      })
      .finally(() => {
        if (active) setResolving(false);
      });

    return () => {
      active = false;
    };
  }, [initialStory, storyId]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen]);

  const handleCopyLink = async () => {
    if (typeof window === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (resolving) {
    return (
      <div className="max-w-4xl mx-auto px-margin-mobile md:px-margin-desktop py-24 text-center flex flex-col items-center gap-4">
        <div className="w-9 h-9 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="font-label-caps text-xs uppercase tracking-widest text-on-surface-variant">
          Loading Full Update...
        </p>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="max-w-2xl mx-auto px-margin-mobile py-24 text-center space-y-6">
        <span className="material-symbols-outlined text-5xl text-on-surface-variant">
          article
        </span>
        <h1 className="font-headline-md text-primary uppercase">Update Not Found</h1>
        <p className="font-body-md text-on-surface-variant">
          This story may have been removed or the link may have changed. You can browse all published school updates below.
        </p>
        <Link
          href="/news"
          className="inline-flex items-center gap-2 px-7 py-3.5 bg-primary text-on-primary font-label-caps text-xs uppercase tracking-widest hover:bg-secondary transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          Back to All Updates
        </Link>
      </div>
    );
  }

  const readMinutes = estimateReadingTimeMinutes(story.description);
  const canonicalStoryUrl = `https://sarvadamodernschool.com/news/${encodeURIComponent(story.id)}`;
  const whatsAppShareHref = `https://wa.me/?text=${encodeURIComponent(
    `${story.title} — Sarvada Modern Secondary School\n${canonicalStoryUrl}`
  )}`;

  return (
    <article className="px-margin-mobile md:px-margin-desktop pt-10 pb-section-padding">
      <div className="max-w-4xl mx-auto">
        {/* Top Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-surface-variant print:hidden"
        >
          <Link
            href="/news"
            className="inline-flex items-center gap-2 font-label-caps text-xs uppercase tracking-widest text-primary hover:text-secondary font-bold transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            All Updates
          </Link>

          <div className="flex items-center gap-2 text-[11px] font-label-caps uppercase tracking-widest text-on-surface-variant">
            <span>Updates</span>
            <span>/</span>
            <span className="text-secondary font-bold">{story.category}</span>
          </div>
        </nav>

        {/* Badges & Meta */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          {story.isPinned && (
            <span className="font-label-caps text-[10px] text-primary uppercase tracking-widest border border-primary/30 px-2.5 py-1 inline-flex items-center gap-1 bg-surface-container-low">
              <span className="material-symbols-outlined text-[13px]">push_pin</span>
              Pinned Update
            </span>
          )}
          <span className="font-label-caps text-[10px] text-secondary uppercase tracking-widest border border-secondary/40 px-2.5 py-1 bg-surface-container-lowest font-bold">
            {story.category}
          </span>
          <span className="font-body-sm text-on-surface-variant text-xs">
            Published {formatPublicDate(story.createdAt || story.updatedAt, { month: "long", day: "numeric", year: "numeric" })}
          </span>
          <span className="font-body-sm text-on-surface-variant/80 text-xs">
            · {readMinutes} min read
          </span>
        </div>

        {/* Title */}
        <h1 className="font-display-lg text-headline-lg-mobile md:text-headline-lg text-primary uppercase leading-[1.1] tracking-tight mb-6">
          {story.title}
        </h1>

        {story.summary && (
          <p className="font-body-lg text-on-surface-variant leading-relaxed mb-8 border-l-4 border-secondary pl-5 py-1">
            {story.summary}
          </p>
        )}

        {/* Event Metadata + Share Toolbar */}
        <div className="bg-surface-container-lowest border border-surface-variant p-5 mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs print:hidden">
          <div className="flex flex-wrap items-center gap-5 text-xs text-primary">
            {story.eventDate && (
              <div className="flex items-center gap-2 font-semibold">
                <span className="material-symbols-outlined text-[18px] text-secondary">
                  calendar_today
                </span>
                <span>{story.eventDate}</span>
              </div>
            )}
            {story.eventTime && (
              <div className="flex items-center gap-2 font-medium text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-secondary">
                  schedule
                </span>
                <span>{story.eventTime}</span>
              </div>
            )}
            {story.eventVenue && (
              <div className="flex items-center gap-2 font-medium text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-secondary">
                  location_on
                </span>
                <span>{story.eventVenue}</span>
              </div>
            )}
            {!story.eventDate && !story.eventTime && !story.eventVenue && (
              <div className="flex items-center gap-2 text-on-surface-variant font-medium">
                <span className="material-symbols-outlined text-[18px] text-secondary">
                  school
                </span>
                <span>Sarvada Modern Secondary School Official Update</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={whatsAppShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-surface-variant bg-surface-container-low hover:border-primary text-xs font-label-caps uppercase tracking-wider text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[15px] text-secondary">share</span>
              WhatsApp
            </a>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-surface-variant bg-surface-container-low hover:border-primary text-xs font-label-caps uppercase tracking-wider text-primary transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">
                {copied ? "check" : "content_copy"}
              </span>
              {copied ? "Copied!" : "Copy Link"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-surface-variant bg-surface-container-low hover:border-primary text-xs font-label-caps uppercase tracking-wider text-primary transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">print</span>
              Print
            </button>
          </div>
        </div>

        {/* Cover Image */}
        {story.imageUrl && (
          <div className="mb-10 bg-surface-container-lowest border border-surface-variant overflow-hidden shadow-sm">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="w-full relative group block cursor-zoom-in"
              aria-label="Enlarge story cover image"
            >
              <img
                src={story.imageUrl}
                alt={story.title}
                className="w-full max-h-[520px] object-contain mx-auto bg-surface-container"
              />
              <span className="absolute bottom-3 right-3 bg-black/70 text-white text-[11px] font-label-caps uppercase tracking-wider px-3 py-1.5 inline-flex items-center gap-1 opacity-90 group-hover:opacity-100 print:hidden">
                <span className="material-symbols-outlined text-[15px]">zoom_in</span>
                View Full Image
              </span>
            </button>
          </div>
        )}

        {/* Full Story Body */}
        <div className="bg-surface-container-lowest border border-surface-variant p-7 md:p-12 shadow-sm mb-10">
          <div
            className="font-body-lg text-on-surface leading-relaxed rich-content space-y-4"
            dangerouslySetInnerHTML={{
              __html: story.description || "<p>No additional details provided.</p>",
            }}
          />

          {/* Optional Attachment Download */}
          {story.attachmentUrl && (
            <div className="mt-10 pt-8 border-t border-surface-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-low p-5 border">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-secondary text-2xl mt-0.5">
                  attach_file
                </span>
                <div>
                  <p className="font-label-caps text-[10px] uppercase tracking-widest text-on-surface-variant">
                    Official Attachment / Document
                  </p>
                  <p className="font-headline-sm text-primary text-base">
                    {story.attachmentLabel || "Download Related Circular / PDF"}
                  </p>
                </div>
              </div>
              <a
                href={story.attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-on-primary font-label-caps text-xs uppercase tracking-widest hover:bg-secondary transition-colors shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]">download</span>
                Open Attachment
              </a>
            </div>
          )}
        </div>

        {/* Previous / Next Update Navigation */}
        {(prevStory || nextStory) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14 print:hidden">
            {prevStory ? (
              <Link
                href={`/news/${prevStory.id}`}
                className="p-6 bg-surface-container-lowest border border-surface-variant hover:border-primary transition-all group"
              >
                <span className="inline-flex items-center gap-1 font-label-caps text-[10px] uppercase tracking-widest text-on-surface-variant mb-2">
                  <span className="material-symbols-outlined text-[14px]">arrow_back</span>
                  Newer / Previous Update
                </span>
                <p className="font-headline-sm text-primary group-hover:text-secondary transition-colors uppercase leading-snug">
                  {prevStory.title}
                </p>
              </Link>
            ) : (
              <div />
            )}

            {nextStory && (
              <Link
                href={`/news/${nextStory.id}`}
                className="p-6 bg-surface-container-lowest border border-surface-variant hover:border-primary transition-all group md:text-right"
              >
                <span className="inline-flex items-center gap-1 font-label-caps text-[10px] uppercase tracking-widest text-on-surface-variant mb-2">
                  Next Update
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </span>
                <p className="font-headline-sm text-primary group-hover:text-secondary transition-colors uppercase leading-snug">
                  {nextStory.title}
                </p>
              </Link>
            )}
          </div>
        )}

        {/* More Updates */}
        {relatedStories.length > 0 && (
          <section className="pt-10 border-t border-surface-variant print:hidden">
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 className="font-headline-md text-primary uppercase">More Updates</h2>
              <Link
                href="/news"
                className="font-label-caps text-xs uppercase tracking-widest text-secondary hover:text-primary font-bold"
              >
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedStories.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/news/${rel.id}`}
                  className="bg-surface-container-lowest border border-surface-variant p-6 hover:border-primary hover:shadow-md transition-all group flex flex-col justify-between gap-4"
                >
                  <div>
                    <span className="font-label-caps text-[10px] text-secondary uppercase tracking-widest block mb-2 font-bold">
                      {rel.category}
                    </span>
                    <h3 className="font-headline-sm text-primary text-lg group-hover:text-secondary transition-colors uppercase leading-snug mb-2">
                      {rel.title}
                    </h3>
                    <p className="font-body-sm text-on-surface-variant line-clamp-2">
                      {getNewsExcerpt(rel, 110)}
                    </p>
                  </div>
                  <span className="font-label-caps text-[10px] uppercase tracking-widest text-primary group-hover:text-secondary font-bold inline-flex items-center gap-1">
                    Open Story
                    <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Help & Enquiries Box */}
        <div className="mt-14 bg-primary text-on-primary p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 print:hidden">
          <div>
            <p className="font-label-caps text-[10px] uppercase tracking-widest text-secondary mb-1">
              Have a Question Regarding This Update?
            </p>
            <h3 className="font-headline-sm text-on-primary">
              Contact the Sarvada Modern School Office
            </h3>
            <p className="font-body-sm text-on-primary/75 mt-1">
              Office Hours: Monday to Saturday, 8:30 AM – 1:30 PM · Helpline: +91 99994 39422
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/contact"
              className="px-6 py-3 bg-secondary text-primary font-label-caps text-xs uppercase tracking-widest font-bold hover:bg-on-primary transition-colors"
            >
              Contact Us
            </Link>
            <Link
              href="/admissions"
              className="px-6 py-3 border border-on-primary/40 text-on-primary font-label-caps text-xs uppercase tracking-widest hover:border-on-primary transition-colors"
            >
              Admissions
            </Link>
          </div>
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {lightboxOpen && story.imageUrl && (
        <div
          className="fixed inset-0 z-[220] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Full image preview"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close image preview"
            className="absolute top-5 right-5 bg-white text-primary p-2.5 rounded-full shadow-lg hover:bg-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
          <img
            src={story.imageUrl}
            alt={story.title}
            className="max-w-full max-h-[90vh] object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </article>
  );
}
