// App-wide settings. Values come from .env (see .env.example).

export const USE_MOCK: boolean = (process.env.EXPO_PUBLIC_USE_MOCK ?? 'true') === 'true';

export type MockScenario = 'nasi_lemak' | 'rice_and_egg' | 'partial' | 'empty';
export const MOCK_SCENARIOS: MockScenario[] = ['nasi_lemak', 'rice_and_egg', 'partial', 'empty'];
/** Starting mock result. It can also be switched at runtime in Settings > Scanning. */
export const MOCK_SCENARIO: MockScenario =
  (process.env.EXPO_PUBLIC_MOCK_SCENARIO as MockScenario | undefined) ?? 'nasi_lemak';

// No trailing slash.
export const API_URL: string = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

// API contract v0.2: the app resizes the long edge to 1280 px before upload.
export const IMAGE_LONG_EDGE = 1280;
export const JPEG_QUALITY = 0.85;

export const REQUEST_TIMEOUT_MS = 30_000;

// API contract v0.2: items below this confidence get a "Check this" badge.
export const LOW_CONFIDENCE = 0.5;

// API contract v0.2, decision 5: photo storage needs the Firebase Blaze plan. Off until then.
export const STORAGE_ENABLED: boolean = process.env.EXPO_PUBLIC_STORAGE_ENABLED === 'true';
