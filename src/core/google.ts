import { google } from "./auth.js";

/** Readable error from a Google API failure (status + Google's message, no stack). */
export class GoogleApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

/** Calls a Google REST endpoint with the configured credentials. */
export async function gapi<T>(method: string, url: string, data?: unknown, params?: Record<string, unknown>): Promise<T> {
  const client = await google();
  try {
    const res = await client.request<T>({ url, method, data, params });
    return res.data;
  } catch (e) {
    const err = e as { status?: number; response?: { status?: number; data?: { error?: { message?: string } } }; message?: string };
    const status = err.response?.status ?? err.status;
    const msg = err.response?.data?.error?.message ?? err.message ?? String(e);
    const hint =
      status === 403
        ? " (check that the API is enabled in your Google Cloud project and that this account has access to the property)"
        : status === 401
          ? " (sign in again: npx seo-senior-mcp auth login)"
          : "";
    throw new GoogleApiError(`Google API ${status ?? ""} ${msg}${hint}`.trim(), status);
  }
}

export const enc = encodeURIComponent;
