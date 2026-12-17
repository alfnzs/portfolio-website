"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";

/**
 * Firebase client SDK. Used only for:
 *  - Admin sign-in (email/password) → ID token exchanged for a session cookie
 *  - Optional Google Analytics events (if a measurement ID is set)
 * Content is never read or written from the browser.
 */
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export const isFirebaseClientConfigured = Boolean(config.apiKey && config.projectId);

export function getClientApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(config);
}
