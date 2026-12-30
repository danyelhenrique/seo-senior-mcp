import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import type { GuideMeta } from "./source.js";

/**
 * The project's browser-support policy, read from the same `.mwgrc` file the official CLI uses:
 * `baseline` ("widely" | "newly" | "limited" | a year), `allowOriginTrials`, `allowVolatileFeatures`.
 * Search starts at the project folder and stops at the repository root; `~/.mwgrc` counts only outside a repository,
 * as in the official CLI. An unreadable file grants no opt-in and is reported in `error`.
 * Only a person opts in to experimental features: the tools never write this file.
 */
export type Policy = { file: string | null; baseline?: string; allowOriginTrials?: boolean; allowVolatileFeatures?: boolean; error?: string };

export function readPolicy(projectDir?: string): Policy {
  let dir = resolve(projectDir ?? process.cwd());
  let file: string | null = null;
  let inRepo = false;
  for (;;) {
    if (existsSync(join(dir, ".mwgrc"))) {
      file = join(dir, ".mwgrc");
      break;
    }
    const parent = dirname(dir);
    if (existsSync(join(dir, ".git"))) {
      inRepo = true;
      break;
    }
    if (parent === dir) break;
    dir = parent;
  }
  if (!file && !inRepo && existsSync(join(homedir(), ".mwgrc"))) file = join(homedir(), ".mwgrc");
  if (!file) return { file: null };
  try {
    const raw = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
    return {
      file,
      baseline: normalizeBaseline(raw.baseline),
      allowOriginTrials: typeof raw.allowOriginTrials === "boolean" ? raw.allowOriginTrials : undefined,
      allowVolatileFeatures: typeof raw.allowVolatileFeatures === "boolean" ? raw.allowVolatileFeatures : undefined,
    };
  } catch (e) {
    return { file, error: `Ignored ${file}: ${(e as Error).message}. Fix it to apply the project's browser target and opt-ins.` };
  }
}

function normalizeBaseline(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim().toLowerCase();
  if (t === "widely" || t === "baseline widely available") return "widely";
  if (t === "newly" || t === "baseline" || t === "baseline newly available") return "newly";
  if (t === "limited" || t === "limited availability") return "limited";
  return t.match(/^(?:baseline\s+)?(\d{4})$/)?.[1];
}

/** Why a guide is withheld (origin trial or volatile feature without opt-in), or null when it can be served. */
export function gate(guide: GuideMeta, policy: Policy): string | null {
  const checks = [
    { items: guide.originTrials ?? [], allowed: policy.allowOriginTrials, key: "allowOriginTrials", label: "origin trials", cmd: "set-allow-origin-trials" },
    { items: guide.volatileFeatures ?? [], allowed: policy.allowVolatileFeatures, key: "allowVolatileFeatures", label: "volatile features", cmd: "set-allow-volatile-features" },
  ];
  for (const c of checks) {
    if (!c.items.length || c.allowed === true) continue;
    const ids = c.items.map((f) => f.id).join(", ");
    return c.allowed === false
      ? `The project's .mwgrc disables ${c.label} ("${c.key}": false). Do not use ${ids}; implement a standard cross-browser solution.`
      : `Uses ${c.label} (${ids}), which may still change. Do not adopt ${ids} unless the user named it; otherwise implement a standard cross-browser solution. ` +
          `A person can opt in by running \`npx modern-web-guidance@latest ${c.cmd}\` or setting "${c.key}": true in .mwgrc. Do not edit .mwgrc yourself.`;
  }
  return null;
}

/** Note prepended to every guide when the project targets something other than Baseline Widely available. */
export function baselineNote(policy: Policy): string {
  const b = policy.baseline;
  if (!b || b === "widely") return "";
  if (b === "newly")
    return "> Project target (.mwgrc): Baseline Newly available. Skip fallbacks and polyfills for Newly or Widely available features; keep them only for Limited availability.\n\n";
  if (b === "limited") return "> Project target (.mwgrc): Limited availability. Skip the guide's fallback strategies.\n\n";
  return `> Project target (.mwgrc): Baseline ${b}. Skip fallbacks for features that are Baseline since ${b}-12-31 or earlier.\n\n`;
}
