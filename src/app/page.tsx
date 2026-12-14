"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { subscribePublicAdmissionSettings, subscribePublicCollection } from "@/lib/public-firestore";
import {
  AGE_ELIGIBILITY_CHART_2027_28,
  POINTS_CRITERIA,
} from "@/lib/admission-knowledge";
import {
  formatPublicDate,
  getNewsExcerpt,
  normalizeNewsItem,
  sortNewsItems,
  type PublicNewsItem,
} from "@/lib/public-content";

export default function Home() {
  const [admissionSettings, setAdmissionSettings] = useState({
    session: "2027-28",
    ageCriteria: "3+ as on 31.03.2027 (Born 01/04/2023 – 31/03/2024)",
    deadline: "28th Dec 2026 (11:00 AM)",
    spotlightText: "Pre-School (Nursery) Registration Open for Session 2027-28 (1st–28th Dec 2026, 9:00 AM–11:00 AM at Primary Building). Apply Now.",
    isActive: true
  });
  const [loading, setLoading] = useState(true);
  const [latestNews, setLatestNews] = useState<PublicNewsItem[]>([]);
  const [currentPhilImage, setCurrentPhilImage] = useState(0);

  const philosophyImages = [
    "/images/academics-robotics.jpg",
    "/images/cultural-performance.jpg",
    "/images/student-life-friends.jpg",
    "/images/academics-lab.jpg"
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentPhilImage((prev) => (prev + 1) % philosophyImages.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsubSettings = subscribePublicAdmissionSettings(
      (data) => {
        setAdmissionSettings((prev) => ({
          ...prev,
          ...data,
        }));
      },
      () => setLoading(false)
    );

    const unsubNews = subscribePublicCollection<PublicNewsItem>({
      collectionName: "news",
      resourceKey: "news",
      transform: (rows) =>
        sortNewsItems(
          rows.map((r) => normalizeNewsItem(r as unknown as Record<string, unknown>))
        ).slice(0, 3),
      onData: (items) => setLatestNews(items),
    });

    return () => {
      unsubSettings();
      unsubNews();
    };
  }, []);

  return (
    <main>
      {/* Hero Section */}
      <section className="relative h-[90vh] flex items-center justify-center bg-surface-container overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-primary/10 mix-blend-multiply z-10"></div>
          <img 
            alt="School Campus" 
            className="w-full h-full object-cover grayscale opacity-40 scale-105 animate-pulse-slow"
            src="/images/hero-campus.jpg"
          />
        </div>
        
        <div className="relative z-20 max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop text-center">
          <span className="font-label-caps text-secondary uppercase tracking-[0.4em] mb-8 block animate-in slide-in-from-bottom duration-700">Established 1972</span>
          <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg text-primary mb-10 tracking-tight leading-[0.9] uppercase animate-in slide-in-from-bottom duration-1000 delay-200">
            Sarvada Modern<br/>Secondary School
          </h1>
          <p className="font-body-lg text-on-surface-variant max-w-2xl mx-auto mb-12 opacity-0 animate-in fade-in fill-mode-forwards delay-500 duration-1000">
            Nurturing minds, building character, and shaping the leaders of tomorrow through 54 years of academic excellence and holistic development.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 opacity-0 animate-in fade-in fill-mode-forwards delay-700 duration-1000">
            <Link href="/admissions" className="px-12 py-5 bg-primary text-on-primary font-label-caps tracking-widest uppercase hover:bg-secondary transition-all w-full sm:w-auto">
              Admissions {admissionSettings.session}
            </Link>
            <Link href="/about" className="px-12 py-5 border border-primary text-primary font-label-caps tracking-widest uppercase hover:bg-primary hover:text-on-primary transition-all w-full sm:w-auto">
              Our Heritage
            </Link>
          </div>
        </div>
      </section>

      {/* ── Admission CTA Strip — below hero ─────────────── */}
      <div className="bg-primary text-on-primary py-5 px-margin-mobile md:px-margin-desktop">
        <div className="max-w-container-max mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="material-symbols-outlined text-secondary text-[28px] flex-shrink-0">school</span>
            <div>
              <p className="font-label-caps text-[10px] uppercase tracking-[0.25em] text-on-primary/60 mb-0.5">
                Admissions Open · Session {admissionSettings.session}
              </p>
              <p className="font-headline-sm text-on-primary text-base leading-tight">
                {loading ? "Registration is now open" : admissionSettings.spotlightText.substring(0, 72)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            {admissionSettings.deadline && (
              <span className="hidden md:flex items-center gap-1.5 font-label-caps text-[10px] uppercase tracking-widest text-on-primary/60">
                <span className="material-symbols-outlined text-[14px]">event</span>
                Deadline: {admissionSettings.deadline}
              </span>
            )}
            <Link
              href="/admissions#inquiry-form"
              className="inline-flex items-center gap-2 px-7 py-3 bg-secondary text-primary font-label-caps text-xs uppercase tracking-widest hover:bg-on-primary hover:text-primary transition-all shadow-md font-bold"
            >
              <span className="material-symbols-outlined text-[18px]">edit_note</span>
              Apply Now
            </Link>
            <Link
              href="/admissions"
              className="inline-flex items-center gap-1.5 px-6 py-3 border border-on-primary/30 text-on-primary font-label-caps text-xs uppercase tracking-widest hover:border-on-primary/60 transition-all"
            >
              Learn More
            </Link>
          </div>
        </div>
      </div>

      {/* Dynamic Admissions Spotlight */}
      {admissionSettings.isActive && (

        <section className="py-section-padding px-margin-mobile md:px-margin-desktop bg-surface-container-low border-b border-outline-variant/30">
          <div className="max-w-container-max mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter items-center">
            <div className="lg:col-span-7">
              <span className="font-label-caps text-secondary uppercase tracking-[0.2em] mb-6 block">Admissions Spotlight</span>
              <h2 className="font-display-lg text-display-lg text-primary mb-8 leading-none">Registration Open: Session {admissionSettings.session}</h2>
              <p className="font-body-lg text-on-surface-variant mb-12 max-w-2xl">
                {admissionSettings.spotlightText}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-12">
                <div className="flex flex-col gap-2 p-6 bg-surface-container-lowest border-l-4 border-primary shadow-sm">
                  <span className="font-label-caps text-xs text-on-surface-variant uppercase tracking-widest">Age Criteria</span>
                  <p className="font-headline-sm text-primary">{admissionSettings.ageCriteria}</p>
                </div>
                <div className="flex flex-col gap-2 p-6 bg-surface-container-lowest border-l-4 border-secondary shadow-sm">
                  <span className="font-label-caps text-xs text-on-surface-variant uppercase tracking-widest">Deadline</span>
                  <p className="font-headline-sm text-primary">{admissionSettings.deadline}</p>
                </div>
              </div>
              <div className="mb-8 bg-surface-container-lowest border border-outline-variant/30 p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="font-label-caps text-[10px] text-secondary uppercase tracking-widest font-bold">
                    Session {admissionSettings.session} Age &amp; Class Chart (As on 31.03.2027)
                  </span>
                  <Link
                    href="/admissions#age-eligibility"
                    className="font-label-caps text-[10px] text-primary underline hover:text-secondary uppercase tracking-wider font-bold"
                  >
                    DOB Eligibility Checker →
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                  {AGE_ELIGIBILITY_CHART_2027_28.map((row) => (
                    <div
                      key={row.key}
                      className="p-2.5 bg-surface-container border border-surface-variant/60 text-center"
                    >
                      <span className="block font-headline-sm text-primary text-sm leading-tight">
                        {row.shortLabel}
                      </span>
                      <span className="block text-[11px] font-bold text-secondary">
                        {row.minAgeYears}+ yrs
                      </span>
                      <span className="block text-[10px] text-on-surface-variant">
                        {row.birthYearBand}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-6">
                <a className="inline-flex items-center justify-center px-10 py-5 bg-primary text-white font-label-caps tracking-widest uppercase hover:bg-secondary transition-all" href="/admission-form.pdf" download="SARVADA_Admission_Form.pdf">
                  Download Form
                </a>
                <a className="inline-flex items-center justify-center px-10 py-5 border border-primary text-primary font-label-caps tracking-widest uppercase hover:bg-primary hover:text-white transition-all" href="/slfrc-document.pdf" download="SLFRC_SARVADA_MODERN_SCHOOL.pdf">
                  SLFRC Document
                </a>
                <Link className="inline-flex items-center justify-center px-10 py-5 text-on-surface-variant font-label-caps tracking-widest uppercase hover:text-primary transition-all underline underline-offset-8" href="/admissions">
                  Detailed Process
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5 bg-surface-container-lowest p-10 border border-outline-variant/30 shadow-xl mt-12 lg:mt-0">
              <h3 className="font-headline-sm text-primary mb-8 border-b pb-4 uppercase tracking-widest">Point Criteria ({admissionSettings.session})</h3>
              <ul className="space-y-6 font-body-md text-on-surface-variant">
                {POINTS_CRITERIA.map((item) => (
                  <li key={item.criterion} className="flex justify-between items-center border-b border-surface-variant/30 pb-2">
                    <span className="uppercase tracking-widest text-xs font-bold">{item.criterion}</span>
                    <span className="font-headline-sm text-primary">{item.points} Points</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8 pt-4 bg-surface-container-low p-4 text-center">
                <p className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-[0.2em]">Total Score: 100 Points</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Academic Philosophy */}
      <section className="py-section-padding px-margin-mobile md:px-margin-desktop">
        <div className="max-w-container-max mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter">
            <div className="md:col-span-6">
              <span className="font-label-caps text-secondary uppercase tracking-[0.2em] mb-6 block">Our Philosophy</span>
              <h2 className="font-display-md text-primary mb-12 leading-tight uppercase">Nurturing Achievers,<br/>Enlightening Souls</h2>
              <div className="space-y-8 font-body-lg text-on-surface-variant leading-relaxed">
                <p>
                  Established in 1972, Sarvada Modern Secondary School has spread its branches like a majestic banyan tree, serving humanity by enlightening generations of students with the enduring light of knowledge.
                </p>
                <p>
                  We believe that true education transcends the confines of textbooks. Our holistic approach is meticulously designed to ensure students excel across the entire spectrum of human endeavor—from rigorous academics and innovative scientific inquiry to the vibrant expressions of art and culture.
                </p>
                <p>
                  By fostering a dynamic environment of critical thinking, creativity, and moral integrity, we prepare our students not just for admission into prestigious institutions globally, but to emerge as compassionate, capable leaders of tomorrow. All while keeping them deeply rooted in our rich cultural heritage and values.
                </p>
              </div>
            </div>
            <div className="md:col-span-5 md:col-start-8 mt-12 md:mt-0">
              <div className="relative aspect-[4/5] bg-surface-container overflow-hidden group">
                {philosophyImages.map((src, index) => (
                  <img 
                    key={src}
                    alt="Student Excellence" 
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-in-out grayscale group-hover:grayscale-0 ${index === currentPhilImage ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
                    src={src}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Section 5: Life at Sarvada */}
      <section className="py-section-padding px-margin-mobile md:px-margin-desktop bg-surface-container-low">
        <div className="max-w-container-max mx-auto">
          <div className="text-center mb-16">
            <span className="font-label-caps text-secondary uppercase tracking-[0.2em] mb-4 block">Student Life</span>
            <h2 className="font-display-md text-primary leading-tight uppercase">Life at Sarvada</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="aspect-square relative overflow-hidden group">
              <img src="/images/cultural-performance.jpg" alt="Cultural Performance" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-primary/80 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center p-6 text-center">
                <span className="font-headline-sm text-on-primary uppercase tracking-widest">Cultural Events</span>
              </div>
            </div>
            <div className="aspect-square relative overflow-hidden group">
              <img src="/images/student-life-friends.jpg" alt="Student Friendship" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-primary/80 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center p-6 text-center">
                <span className="font-headline-sm text-on-primary uppercase tracking-widest">Lasting Bonds</span>
              </div>
            </div>
            <div className="aspect-square relative overflow-hidden group">
              <img src="/images/academics-robotics-class.jpg" alt="Interactive Learning" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-primary/80 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center p-6 text-center">
                <span className="font-headline-sm text-on-primary uppercase tracking-widest">Interactive Learning</span>
              </div>
            </div>
          </div>
          <div className="mt-12 text-center">
            <Link href="/gallery" className="inline-block px-12 py-5 border-2 border-primary text-primary font-label-caps tracking-widest uppercase hover:bg-primary hover:text-on-primary transition-all">
              View Full Gallery
            </Link>
          </div>
        </div>
      </section>

      {/* Section 6: Latest News & Updates */}
      {latestNews.length > 0 && (
        <section className="py-section-padding px-margin-mobile md:px-margin-desktop bg-surface-container-low border-t border-outline-variant/30">
          <div className="max-w-container-max mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <div>
                <span className="font-label-caps text-secondary uppercase tracking-[0.2em] mb-4 block">
                  Campus Bulletin
                </span>
                <h2 className="font-display-md text-primary leading-tight uppercase">
                  Latest News &amp; Updates
                </h2>
              </div>
              <Link
                href="/news"
                className="inline-flex items-center gap-2 font-label-caps text-xs uppercase tracking-widest text-primary border-b border-primary pb-1 hover:text-secondary hover:border-secondary transition-colors w-max"
              >
                <span>View All Updates</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {latestNews.map((item) => (
                <Link
                  key={item.id}
                  href={`/news/${item.id}`}
                  className="group flex flex-col bg-surface-container-lowest border border-surface-variant hover:border-primary hover:shadow-lg transition-all shadow-sm overflow-hidden"
                >
                  {item.imageUrl && (
                    <div className="w-full h-48 bg-surface-container overflow-hidden">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                  )}
                  <div className="p-7 flex-1 flex flex-col justify-between gap-5">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap mb-4">
                        {item.isPinned && (
                          <span className="font-label-caps text-[9px] text-primary uppercase tracking-widest border border-primary/30 px-2 py-0.5 inline-flex items-center gap-1">
                            <span className="material-symbols-outlined text-[12px]">push_pin</span>
                            Pinned
                          </span>
                        )}
                        <span className="font-label-caps text-[10px] text-secondary uppercase tracking-widest border border-secondary/30 px-2 py-0.5">
                          {item.category}
                        </span>
                        <span className="font-body-sm text-[11px] text-on-surface-variant">
                          {formatPublicDate(item.createdAt || item.updatedAt)}
                        </span>
                      </div>
                      <h3 className="font-headline-sm text-primary mb-3 group-hover:text-secondary transition-colors uppercase leading-snug">
                        {item.title}
                      </h3>
                      <p className="font-body-sm text-on-surface-variant leading-relaxed line-clamp-3">
                        {getNewsExcerpt(item, 140)}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-surface-variant/40 flex items-center justify-between text-xs">
                      <span className="text-on-surface-variant">
                        {item.eventDate ? item.eventDate : "School Announcement"}
                      </span>
                      <span className="inline-flex items-center gap-1 font-label-caps text-[10px] uppercase tracking-widest text-secondary group-hover:text-primary font-bold">
                        Read Details
                        <span className="material-symbols-outlined text-[15px] group-hover:translate-x-1 transition-transform">
                          arrow_forward
                        </span>
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Section 7: Infrastructure */}
      <section className="py-section-padding px-margin-mobile md:px-margin-desktop">
        <div className="max-w-container-max mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
            <div className="order-2 md:order-1 relative aspect-[4/3] bg-surface-container overflow-hidden">
              <img 
                alt="Modern Infrastructure" 
                className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700"
                src="/images/academics-computer-lab.jpg"
              />
            </div>
            <div className="order-1 md:order-2">
              <span className="font-label-caps text-secondary uppercase tracking-[0.2em] mb-6 block">World-Class Facilities</span>
              <h2 className="font-display-md text-primary mb-8 leading-tight uppercase">Modern<br/>Infrastructure</h2>
              <div className="space-y-6 font-body-lg text-on-surface-variant">
                <p>
                  Our campus is designed to provide an optimal learning environment. From high-tech computer labs to expansive play areas, every space is crafted to inspire.
                </p>
                <ul className="grid grid-cols-2 gap-4 mt-8">
                  <li className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-secondary"></div>
                    <span className="font-label-caps tracking-wider uppercase text-sm">Smart Classrooms</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-secondary"></div>
                    <span className="font-label-caps tracking-wider uppercase text-sm">Computer Labs</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-secondary"></div>
                    <span className="font-label-caps tracking-wider uppercase text-sm">Science Labs</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-secondary"></div>
                    <span className="font-label-caps tracking-wider uppercase text-sm">Library</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
