// Talks to the backend (or the mock). Implements API contract v0.2.

import { API_URL, MOCK_SCENARIO, REQUEST_TIMEOUT_MS, USE_MOCK, type MockScenario } from '@/src/config';
import { getMockResponse } from '@/src/api/mockFixtures';
import { auth } from '@/firebaseConfig';
import type { AnalyzeResponse, ApiErrorBody } from '@/src/types/api';

export class AnalyzeError extends Error {
  code: string;
  status?: number;
  constructor(code: string, message: string, status?: number) {
    super(message);
    this.name = 'AnalyzeError';
    this.code = code;
    this.status = status;
  }
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export interface AnalyzeOptions {
  /** Mock mode only: which fixture to return (Settings > Scanning > Mock result). */
  scenario?: MockScenario;
  /** Lets the Analysing screen cancel the request. */
  signal?: AbortSignal;
}

/** Sends one prepared JPEG to POST /analyze and returns the parsed result. */
export async function analyzeMeal(imageUri: string, options: AnalyzeOptions = {}): Promise<AnalyzeResponse> {
  if (USE_MOCK) {
    await delay(1500); // so the Analysing state is visible
    if (options.signal?.aborted) throw new AnalyzeError('cancelled', 'Cancelled.');
    return getMockResponse(options.scenario ?? MOCK_SCENARIO);
  }

  if (!API_URL) {
    throw new AnalyzeError('config', 'The backend address is not set. Add EXPO_PUBLIC_API_URL to your .env file.');
  }

  // The contract says the app always sends the token. The backend ignores it while the check is off.
  const token = await auth.currentUser?.getIdToken();

  const form = new FormData();
  form.append('image', { uri: imageUri, name: 'meal.jpg', type: 'image/jpeg' } as unknown as Blob);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  options.signal?.addEventListener('abort', () => controller.abort());

  try {
    // Do NOT set Content-Type yourself: fetch must add the multipart boundary.
    const res = await fetch(`${API_URL}/analyze`, {
      method: 'POST',
      headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: form,
      signal: controller.signal,
    });

    if (!res.ok) {
      let body: ApiErrorBody | null = null;
      try {
        body = (await res.json()) as ApiErrorBody;
      } catch {
        // not JSON; fall through to the generic message
      }
      throw new AnalyzeError(
        body?.error?.code ?? 'http_error',
        body?.error?.message ?? `The server returned an error (${res.status}).`,
        res.status,
      );
    }

    return (await res.json()) as AnalyzeResponse;
  } catch (e) {
    if (e instanceof AnalyzeError) throw e;
    if (options.signal?.aborted) throw new AnalyzeError('cancelled', 'Cancelled.');
    if (e instanceof Error && e.name === 'AbortError') {
      throw new AnalyzeError('timeout', 'The server took too long to answer. Please try again.');
    }
    throw new AnalyzeError(
      'network',
      'Could not reach the server. Check that your phone and computer are on the same network and that the address in .env is right.',
    );
  } finally {
    clearTimeout(timer);
  }
}

/** GET /health. Handy for a "backend connected" indicator while developing. */
export async function checkHealth(): Promise<boolean> {
  if (USE_MOCK) return true;
  if (!API_URL) return false;
  try {
    const res = await fetch(`${API_URL}/health`);
    return res.ok;
  } catch {
    return false;
  }
}
