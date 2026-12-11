"use client";

import { collection, doc, onSnapshot, type DocumentData } from "firebase/firestore";
import { ensurePublicAuth, publicDb } from "@/lib/firebase";
import {
  projectPublicAdmissionSettings,
  type PublicAdmissionSettings,
  type PublicResourceKey,
} from "@/lib/public-content";

type PublicRecord = Record<string, unknown>;

export async function fetchPublicResources(
  keys: PublicResourceKey[]
): Promise<Partial<Record<PublicResourceKey, unknown>> | null> {
  try {
    const res = await fetch(
      `/api/public/content?collections=${encodeURIComponent(keys.join(","))}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.success || !json?.data) return null;
    return json.data;
  } catch (err) {
    console.warn("Public content API fallback note:", err);
    return null;
  }
}

interface SubscribeCollectionOptions<T> {
  collectionName: string;
  resourceKey: PublicResourceKey;
  transform?: (rawItems: T[]) => T[];
  onData: (items: T[]) => void;
  onSettled?: () => void;
}

/**
 * Resiliency wrapper for public Firestore collections:
 * 1) Fetches allowlisted data via /api/public/content (works without client auth/indexes)
 * 2) Authenticates the isolated publicReader Firebase app & attaches a live listener
 * 3) Always invokes onSettled() on API completion, snapshot, or listener error so UI never spins forever
 */
export function subscribePublicCollection<T = PublicRecord>({
  collectionName,
  resourceKey,
  transform,
  onData,
  onSettled,
}: SubscribeCollectionOptions<T>): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;
  let hasRealtimeSnapshot = false;

  const mapAndEmit = (rows: PublicRecord[]) => {
    if (cancelled) return;
    const typedRows = rows as unknown as T[];
    const output = transform ? transform(typedRows) : typedRows;
    onData(output);
    onSettled?.();
  };

  fetchPublicResources([resourceKey]).then((apiData) => {
    if (cancelled) return;
    const list = apiData?.[resourceKey];
    if (Array.isArray(list) && !hasRealtimeSnapshot) {
      mapAndEmit(list as PublicRecord[]);
    } else if (!hasRealtimeSnapshot) {
      onSettled?.();
    }
  });

  ensurePublicAuth().then(() => {
    if (cancelled) return;
    unsubscribeSnapshot = onSnapshot(
      collection(publicDb, collectionName),
      (snapshot) => {
        hasRealtimeSnapshot = true;
        const rows = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as DocumentData),
        }));
        mapAndEmit(rows);
      },
      (err) => {
        console.warn(`Public listener warning (${collectionName}):`, err?.message || err);
        onSettled?.();
      }
    );
  });

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
    }
  };
}

/**
 * Resiliency wrapper for public admission settings (`settings/admissions`).
 */
export function subscribePublicAdmissionSettings(
  onData: (settings: PublicAdmissionSettings) => void,
  onSettled?: () => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;
  let hasRealtimeSnapshot = false;

  fetchPublicResources(["settings_admissions"]).then((apiData) => {
    if (cancelled) return;
    const rawSettings = apiData?.settings_admissions;
    const projected =
      rawSettings && typeof rawSettings === "object"
        ? projectPublicAdmissionSettings(rawSettings as PublicRecord)
        : null;
    if (projected && !hasRealtimeSnapshot) {
      onData(projected);
    }
    onSettled?.();
  });

  ensurePublicAuth().then(() => {
    if (cancelled) return;
    unsubscribeSnapshot = onSnapshot(
      doc(publicDb, "settings", "admissions"),
      (snapshot) => {
        if (snapshot.exists()) {
          hasRealtimeSnapshot = true;
          const projected = projectPublicAdmissionSettings(snapshot.data() as PublicRecord);
          if (projected) onData(projected);
        }
        onSettled?.();
      },
      (err) => {
        console.warn("Public listener warning (settings/admissions):", err?.message || err);
        onSettled?.();
      }
    );
  });

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
    }
  };
}
