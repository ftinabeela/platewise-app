// Talks to the real backend. Implements API contract v0.2. There is no mock mode any more.

import { API_URL, REQUEST_TIMEOUT_MS } from '@/src/config';
import { auth } from '@/firebaseConfig';
import { File as FsFile } from 'expo-file-system';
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

export interface AnalyzeOptions {
  /** Lets the Analysing screen cancel the request. */
  signal?: AbortSignal;
}

/** Sends one prepared JPEG to POST /analyze and returns the parsed result. */
export async function analyzeMeal(imageUri: string, options: AnalyzeOptions = {}): Promise<AnalyzeResponse> {
  if (!API_URL) {
    throw new AnalyzeError('config', 'The backend address is not set. Add EXPO_PUBLIC_API_URL to your .env file.');
  }

  // The contract says the app always sends the token. The backend ignores it while the check is off.
  const token = await auth.currentUser?.getIdToken();

  const form = new FormData();
  // Expo SDK 58's fetch does not accept React Native's { uri, name, type } parts
  // ("Unsupported FormDataPart implementation"). An expo-file-system File works: it
  // implements Blob and exposes bytes(), which Expo's FormData encoder reads.
  form.append('image', new FsFile(imageUri) as unknown as Blob, 'meal.jpg');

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

    const result = (await res.json()) as AnalyzeResponse;
    // The backend's demo detector returns the same canned foods for every photo. Never show that as a real result.
    if (typeof result.model_version === 'string' && result.model_version.toLowerCase().startsWith('mock')) {
      throw new AnalyzeError(
        'demo_detector',
        'The backend is running its demo detector, not the trained model. Start it with DETECTOR=yolo and the weights file (see backend/README.md).',
      );
    }
    return result;
  } catch (e) {
    if (e instanceof AnalyzeError) throw e;
    if (options.signal?.aborted) throw new AnalyzeError('cancelled', 'Cancelled.');
    if (e instanceof Error && e.name === 'AbortError') {
      throw new AnalyzeError('timeout', 'The server took too long to answer. Please try again.');
    }
    // The real reason goes to the Expo terminal, so problems like a bad upload format can be traced.
    console.warn('analyzeMeal failed', API_URL, e);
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
  if (!API_URL) return false;
  try {
    const res = await fetch(`${API_URL}/health`);
    return res.ok;
  } catch {
    return false;
  }
}
