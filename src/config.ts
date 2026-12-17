// App-wide settings. Values come from .env (see .env.example).

// No trailing slash.
export const API_URL: string = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

// API contract v0.2: the app resizes the long edge to 1280 px before upload.
export const IMAGE_LONG_EDGE = 1280;
export const JPEG_QUALITY = 0.85;

export const REQUEST_TIMEOUT_MS = 30_000;

// API contract v0.2: items below this confidence get a "Check this" badge.
export const LOW_CONFIDENCE = 0.5;

// Meal photos (decision 5 revised): Firebase Storage needs the Blaze plan, so the app keeps a small
// JPEG thumbnail inside the meal itself (a base64 data URI in the Firestore document and on the phone).
export const THUMB_LONG_EDGE = 480;
export const THUMB_QUALITY = 0.6;

// Firebase Storage (Blaze plan). When true, the full scanned photo is uploaded on save and the
// thumbnail above is only used if the upload fails.
export const STORAGE_ENABLED: boolean = process.env.EXPO_PUBLIC_STORAGE_ENABLED === 'true';
