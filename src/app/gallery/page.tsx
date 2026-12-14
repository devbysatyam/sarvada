"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { subscribePublicCollection } from "@/lib/public-firestore";
import { sortByTimestampDesc } from "@/lib/public-content";

interface GalleryItem {
  id: string;
  url: string;
  caption: string;
  category: string;
}

interface HeritageMilestone {
  era: string;
  title: string;
  description: string;
  img: string;
  objectPosition?: string;
}

const HERITAGE_MILESTONES: HeritageMilestone[] = [
  {
    era: "Established 1972",
    title: "Founder's Vision — Mr. Lalit Paliwal",
    description:
      "Founded in 1972 under Sarvada Shiksha Samiti to bring value-based, disciplined education to families in Sadatpur and North East Delhi.",
    img: "/images/founder.jpg",
    objectPosition: "object-top",
  },
  {
    era: "CBSE Aff. 2730164 · Code 07030327105",
    title: "Sarvada Modern Sec. School Campus",
    description:
      "Our campus at A/18 Gali no. 1, Sukkar Bazar, Sadatpur, Karawal Nagar housing the Nursery, Primary, and Secondary academic wings.",
    img: "/images/2hero-campus.jpg",
    objectPosition: "object-center",
  },
  {
    era: "1972 – 2026 · 54 Years",
    title: "Culture, Character & Holistic Growth",
    description:
      "Serving generations of learners for over five decades through academics, cultural festivals, computer & science labs, and student leadership.",
    img: "/images/cultural-performance.jpg",
    objectPosition: "object-top",
  },
];

export default function GalleryPage() {
  const [firebaseItems, setFirebaseItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [lightboxItem, setLightboxItem] = useState<{
    src: string;
    title: string;
    subtitle: string;
  } | null>(null);

  const localGalleryItems: GalleryItem[] = [
    { id: "1", url: "/images/cultural-performance.jpg", caption: "Annual Day Performance", category: "Cultural" },
    { id: "2", url: "/images/cultural-fancy-dress.jpg", caption: "Fancy Dress Competition", category: "Cultural" },
    { id: "3", url: "/images/student-life-birthday.jpg", caption: "Student Birthday Celebration", category: "Celebrations" },
    { id: "4", url: "/images/student-life-friends.jpg", caption: "Student Bonds", category: "Academic" },
    { id: "5", url: "/images/infrastructure-building.jpg", caption: "Main Building", category: "Infrastructure" },
    { id: "6", url: "/images/infrastructure-staircase.jpg", caption: "Campus Staircase & Corridor", category: "Infrastructure" },
    { id: "7", url: "/images/academics-computer-lab.jpg", caption: "Computer Lab", category: "Academic" },
    { id: "8", url: "/images/infrastructure-reception.jpg", caption: "School Reception", category: "Infrastructure" },
    { id: "9", url: "/images/academics-robotics-class.jpg", caption: "Robotics Workshop", category: "Academic" },
    { id: "10", url: "/images/academics-robotics-close.jpg", caption: "Hands-on Learning", category: "Academic" },
    { id: "11", url: "/images/academics-lab.jpg", caption: "Science Laboratory", category: "Academic" },
    { id: "12", url: "/images/cultural-celebration.jpg", caption: "Festival Celebrations", category: "Celebrations" },
    { id: "13", url: "/images/2hero-campus.jpg", caption: "School Main Entrance", category: "Infrastructure" },
    { id: "14", url: "/images/hero-campus.jpg", caption: "School Campus", category: "Infrastructure" },
  ];

  useEffect(() => {
    return subscribePublicCollection<GalleryItem>({
      collectionName: "gallery",
      resourceKey: "gallery",
      transform: (rows) => sortByTimestampDesc(rows, "createdAt"),
      onData: (data) => setFirebaseItems(data),
      onSettled: () => setLoading(false),
    });
  }, []);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxItem]);

  const items =
    activeCategory === "All"
      ? [...firebaseItems, ...localGalleryItems]
      : [
          ...firebaseItems.filter((item) => item.category === activeCategory),
          ...localGalleryItems.filter((item) => item.category === activeCategory),
        ];

  const categories = [
    "All",
    "Infrastructure",
    "Academic",
    "Cultural",
    "Sports",
    "Celebrations",
    "Technology",
    "Workshop",
    "Field Trips",
    "Laboratory",
    "Assembly",
  ];

  return (
    <div className="flex-grow">
      {/* Hero Header */}
      <section className="px-margin-mobile md:px-margin-desktop py-section-padding max-w-container-max mx-auto text-center md:text-left">
        <div className="max-w-3xl">
          <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg text-primary mb-gutter uppercase tracking-tighter">
            Visual Showcase
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant leading-relaxed">
            A window into the vibrant life at Sarvada Modern School. Explore our real campus spaces, academic labs, cultural celebrations, and student milestones.
          </p>
        </div>
      </section>

      {/* Filter Tabs */}
      <section className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto mb-16">
        <div className="flex border-b border-surface-variant gap-8 overflow-x-auto no-scrollbar scroll-smooth">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              title={`Filter by ${cat}`}
              className={`flex flex-col items-center justify-center border-b-[3px] pb-4 pt-4 whitespace-nowrap transition-all cursor-pointer ${
                activeCategory === cat
                  ? "border-b-primary text-primary"
                  : "border-b-transparent text-on-surface-variant hover:text-primary"
              }`}
            >
              <span className="font-label-caps text-xs font-bold uppercase tracking-widest">
                {cat}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Masonry / Responsive Photo Grid */}
      <section className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto mb-section-padding">
        {loading ? (
          <div className="py-40 text-center flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="font-label-caps text-xs text-on-surface-variant uppercase tracking-widest">
              Loading Campus Gallery...
            </p>
          </div>
        ) : items.length === 0 ? (
          <div className="py-40 text-center border border-dashed border-surface-variant">
            <p className="font-body-lg text-on-surface-variant italic">
              No images currently published in this category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setLightboxItem({
                    src: item.url,
                    title: item.caption,
                    subtitle: item.category,
                  })
                }
                className="relative aspect-square rounded-lg overflow-hidden bg-surface-container group cursor-zoom-in shadow-sm hover:shadow-2xl transition-all duration-500 text-left w-full"
              >
                <img
                  alt={item.caption}
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 group-hover:scale-105"
                  src={item.url}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-8">
                  <span className="text-secondary font-label-caps text-[10px] uppercase tracking-widest mb-2 border border-secondary w-fit px-2 py-0.5">
                    {item.category}
                  </span>
                  <h3 className="text-on-primary font-headline-sm leading-snug">
                    {item.caption}
                  </h3>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Institutional Heritage Section — Authentic School Photographs & Milestones */}
      <section className="bg-surface-container-low py-section-padding px-margin-mobile md:px-margin-desktop border-t border-outline-variant/30">
        <div className="max-w-container-max mx-auto">
          <div className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-gutter">
            <div className="max-w-2xl">
              <h2 className="font-headline-md text-headline-md text-primary mb-4 uppercase">
                Institutional Heritage
              </h2>
              <p className="font-body-lg text-on-surface-variant">
                Real milestones and authentic moments from Sarvada Modern Secondary School&apos;s 54-year journey since 1972.
              </p>
            </div>
            <Link
              className="text-secondary font-label-caps text-xs uppercase tracking-widest flex items-center gap-2 hover:text-primary transition-colors border-b border-secondary hover:border-primary pb-1 w-max"
              href="/about"
            >
              Our Full History
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {HERITAGE_MILESTONES.map((milestone) => (
              <div key={milestone.title} className="flex flex-col group">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxItem({
                      src: milestone.img,
                      title: milestone.title,
                      subtitle: milestone.era,
                    })
                  }
                  className="aspect-[4/3] bg-surface-variant overflow-hidden border border-surface-variant cursor-zoom-in relative w-full text-left"
                >
                  <img
                    alt={milestone.title}
                    className={`w-full h-full object-cover ${milestone.objectPosition || "object-center"} group-hover:scale-105 transition-transform duration-700`}
                    src={milestone.img}
                  />
                </button>
                <p className="font-label-caps text-secondary uppercase tracking-widest text-[10px] mt-5 font-bold">
                  {milestone.era}
                </p>
                <h4 className="font-headline-sm text-lg text-primary mt-1.5 group-hover:text-secondary transition-colors">
                  {milestone.title}
                </h4>
                <p className="font-body-sm text-on-surface-variant leading-relaxed mt-2">
                  {milestone.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-[220] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxItem(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxItem(null)}
            aria-label="Close image preview"
            className="absolute top-5 right-5 bg-white text-primary p-2.5 rounded-full shadow-lg hover:bg-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
          <div
            className="max-w-4xl w-full flex flex-col items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxItem.src}
              alt={lightboxItem.title}
              className="max-h-[78vh] w-auto max-w-full object-contain shadow-2xl"
            />
            <div className="text-center text-white">
              <p className="font-label-caps text-[10px] uppercase tracking-widest text-secondary">
                {lightboxItem.subtitle}
              </p>
              <h3 className="font-headline-sm text-xl mt-1">{lightboxItem.title}</h3>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
