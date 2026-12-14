import type { Metadata } from "next";
import NewsStoryView from "@/components/NewsStoryView";
import { fetchFirestoreCollection, fetchFirestoreDocument } from "@/lib/firebase-rest";
import {
  getNewsExcerpt,
  normalizeNewsItem,
  sortNewsItems,
  type PublicNewsItem,
} from "@/lib/public-content";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

async function loadStoryContext(rawId: string): Promise<{
  story: PublicNewsItem | null;
  prevStory: PublicNewsItem | null;
  nextStory: PublicNewsItem | null;
  relatedStories: PublicNewsItem[];
}> {
  const storyId = decodeURIComponent(rawId);
  const rawList = await fetchFirestoreCollection("news");
  const normalizedList = sortNewsItems(
    rawList.map((row) => normalizeNewsItem(row as Record<string, unknown>))
  );

  const idx = normalizedList.findIndex((item) => item.id === storyId);
  if (idx !== -1) {
    return {
      story: normalizedList[idx],
      prevStory: idx > 0 ? normalizedList[idx - 1] : null,
      nextStory: idx < normalizedList.length - 1 ? normalizedList[idx + 1] : null,
      relatedStories: normalizedList.filter((item) => item.id !== storyId).slice(0, 3),
    };
  }

  const single = await fetchFirestoreDocument("news", storyId);
  if (single) {
    return {
      story: normalizeNewsItem(single),
      prevStory: null,
      nextStory: normalizedList[0] || null,
      relatedStories: normalizedList.slice(0, 3),
    };
  }

  return {
    story: null,
    prevStory: null,
    nextStory: null,
    relatedStories: normalizedList.slice(0, 3),
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const storyId = decodeURIComponent(id);
  const single = await fetchFirestoreDocument("news", storyId);

  if (!single) {
    return {
      title: "School Update | Sarvada Modern School",
      description:
        "Read official announcements, event details, and campus updates from Sarvada Modern Secondary School.",
      alternates: { canonical: `/news/${storyId}` },
    };
  }

  const story = normalizeNewsItem(single);
  const excerpt = getNewsExcerpt(story, 160);
  const ogImage = story.imageUrl || "/logo.png";

  return {
    title: `${story.title} | Updates | Sarvada Modern School`,
    description: excerpt,
    alternates: { canonical: `/news/${story.id}` },
    openGraph: {
      title: story.title,
      description: excerpt,
      url: `https://sarvadamodernschool.com/news/${story.id}`,
      type: "article",
      images: [{ url: ogImage, alt: story.title }],
    },
  };
}

export default async function NewsStoryPage({ params }: Props) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const { story, prevStory, nextStory, relatedStories } = await loadStoryContext(decodedId);

  return (
    <NewsStoryView
      storyId={decodedId}
      initialStory={story}
      initialPrev={prevStory}
      initialNext={nextStory}
      initialRelated={relatedStories}
    />
  );
}
