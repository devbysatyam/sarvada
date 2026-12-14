import { NextResponse } from "next/server";
import { fetchFirestoreCollection, fetchFirestoreDocument } from "@/lib/firebase-rest";
import {
  filterAndSortNotices,
  isValidPublicResourceKey,
  normalizeNewsItem,
  projectPublicAdmissionSettings,
  sortByTimestampAsc,
  sortByTimestampDesc,
  sortNewsItems,
  type PublicResourceKey,
} from "@/lib/public-content";

export const dynamic = "force-dynamic";

async function loadPublicResource(key: PublicResourceKey): Promise<unknown> {
  switch (key) {
    case "news": {
      const rows = await fetchFirestoreCollection("news");
      return sortNewsItems(rows.map((r) => normalizeNewsItem(r as Record<string, unknown>)));
    }
    case "notices": {
      const rows = await fetchFirestoreCollection("notices");
      return filterAndSortNotices(rows, "All");
    }
    case "gallery": {
      const rows = await fetchFirestoreCollection("gallery");
      return sortByTimestampDesc(rows, "createdAt");
    }
    case "staff": {
      const rows = await fetchFirestoreCollection("staff");
      return sortByTimestampAsc(rows, "createdAt").map((m) => ({
        id: m.id,
        name: m.name || "",
        designation: m.designation || "",
        department: m.department || "",
        qualification: m.qualification || "",
        subject: m.subject || "",
        experience: m.experience || "",
        imageUrl: m.imageUrl || "",
      }));
    }
    case "results": {
      const rows = await fetchFirestoreCollection("results");
      return sortByTimestampDesc(rows, "createdAt");
    }
    case "compliance": {
      const rows = await fetchFirestoreCollection("compliance");
      return sortByTimestampDesc(rows, "updatedAt");
    }
    case "timetables": {
      const rows = await fetchFirestoreCollection("timetables");
      return sortByTimestampDesc(rows, "createdAt");
    }
    case "settings_admissions": {
      const doc = await fetchFirestoreDocument("settings", "admissions");
      return projectPublicAdmissionSettings(doc);
    }
  }
}

/**
 * GET /api/public/content?collections=news,notices
 * Serves allowlisted public school portal content over server-side Firebase REST
 * so normal unauthenticated visitors always see updates even when client
 * Firestore rules require authentication.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawParam = searchParams.get("collections") || searchParams.get("collection") || "";

    const requestedKeys = Array.from(
      new Set(
        rawParam
          .split(",")
          .map((s) => s.trim())
          .filter(isValidPublicResourceKey)
      )
    );

    if (requestedKeys.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Specify one or more valid public collections via ?collections=...",
        },
        { status: 400 }
      );
    }

    const entries = await Promise.all(
      requestedKeys.map(async (key) => [key, await loadPublicResource(key)] as const)
    );

    const data: Partial<Record<PublicResourceKey, unknown>> = {};
    for (const [key, val] of entries) {
      data[key] = val;
    }

    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err: unknown) {
    console.error("GET /api/public/content error:", err);
    const message = err instanceof Error ? err.message : "Failed to load public content";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
