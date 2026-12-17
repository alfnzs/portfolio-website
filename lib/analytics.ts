"use client";

/**
 * Basic analytics (PRD §13) via Google Analytics for Firebase — free tier.
 * No-ops unless NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID is set.
 *
 * Events: cv_download, project_view, contact_click, linkedin_click, github_click
 */
export type AnalyticsEvent =
  | "cv_download"
  | "project_view"
  | "contact_click"
  | "linkedin_click"
  | "github_click";

let analyticsPromise: Promise<import("firebase/analytics").Analytics | null> | null = null;

function loadAnalytics() {
  if (!process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID) return Promise.resolve(null);
  analyticsPromise ??= (async () => {
    const [{ getClientApp }, { getAnalytics, isSupported }] = await Promise.all([
      import("./firebase/client"),
      import("firebase/analytics"),
    ]);
    return (await isSupported()) ? getAnalytics(getClientApp()) : null;
  })().catch(() => null);
  return analyticsPromise;
}

export function track(event: AnalyticsEvent, params?: Record<string, string>) {
  void loadAnalytics().then(async (analytics) => {
    if (!analytics) return;
    const { logEvent } = await import("firebase/analytics");
    logEvent(analytics, event as string, params);
  });
}
