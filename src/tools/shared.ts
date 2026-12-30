/** Helpers every tool group uses: the result wrapper, annotations and common input schemas. */
import { z } from "zod";
import { AuthError } from "../core/auth.js";
import * as gsc from "../domains/google/gsc.js";
import { SITE_TYPES } from "../domains/events/catalog.js";

export type Result = { content: { type: "text"; text: string }[]; isError?: boolean };

/** Runs a tool and returns JSON text; errors come back as a readable message (isError). */
export async function run(fn: () => Promise<unknown>): Promise<Result> {
  try {
    const out = await fn();
    return { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] };
  } catch (e) {
    const msg = e instanceof AuthError ? e.message : `Error: ${(e as Error).message}`;
    return { content: [{ type: "text", text: msg }], isError: true };
  }
}

export const READ = { readOnlyHint: true, openWorldHint: true } as const;
export const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: true } as const;
export const confirm = z
  .boolean()
  .default(false)
  .describe("false (default) = dry run: returns what would change. true = apply. Only set true after the user approved the dry-run plan.");
export const siteUrl = z
  .string()
  .describe('Search Console property exactly as listed by gsc_list_sites, e.g. "sc-domain:example.com" or "https://example.com/".');
export const dateRange = {
  days: z.number().int().min(1).max(480).default(28).describe("Last N days (ending 3 days ago, as Search Console data lags)."),
  startDate: z.string().optional().describe("YYYY-MM-DD; overrides days."),
  endDate: z.string().optional().describe("YYYY-MM-DD; overrides days."),
};
export const pickRange = (a: { days: number; startDate?: string; endDate?: string }) =>
  a.startDate && a.endDate ? { startDate: a.startDate, endDate: a.endDate } : gsc.range(a.days);
export const siteTypes = z.array(z.enum(SITE_TYPES)).min(1);
export const projectDir = z.string().describe("Absolute path of the site's repository on this machine.");
