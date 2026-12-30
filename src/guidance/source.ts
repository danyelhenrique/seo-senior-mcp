import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Adapter for the bundled `modern-web-guidance` package (Chrome team, Apache-2.0 code, CC-BY 4.0 guides).
 * It ships its own offline search index and the guides as Markdown, so nothing is downloaded at run time
 * and the CLI (with its telemetry) is never started. This is the only file that knows the package layout:
 * if a new version moves things, only this file changes.
 */

export type GuideMeta = {
  id: string;
  description: string;
  category: string;
  featuresUsed: string[];
  tokenCount: number;
  originTrials?: { id: string }[];
  volatileFeatures?: { id: string }[];
};

export type SearchHit = { id: string; description: string; category: string; featuresUsed?: string[]; tokenCount: number; similarity: number };

type SearchModule = { searchUseCases(query: string, limit?: number, minSimilarity?: number): Promise<SearchHit[]> };

const PKG = "modern-web-guidance";

let root: string | undefined;
function skillDir(): string {
  if (!root) {
    const pkgJson = createRequire(import.meta.url).resolve(`${PKG}/package.json`);
    root = join(dirname(pkgJson), "skills", "modern-web-guidance");
  }
  return root;
}

let meta: { version: string; skillVersion: string } | undefined;
export function packageInfo() {
  if (!meta) {
    const dir = skillDir();
    const pkg = JSON.parse(readFileSync(join(dir, "..", "..", "package.json"), "utf8")) as { version: string };
    meta = { version: pkg.version, skillVersion: readFileSync(join(dir, "skill-version.txt"), "utf8").trim() };
  }
  return meta;
}

let index: Map<string, GuideMeta> | undefined;
export function guideIndex(): Map<string, GuideMeta> {
  if (!index) {
    const list = JSON.parse(readFileSync(join(skillDir(), "gen", "guides.json"), "utf8")) as GuideMeta[];
    index = new Map(list.map((g) => [g.id, g]));
  }
  return index;
}

let search: Promise<SearchModule> | undefined;
/** Hybrid search (embeddings + BM25) that ships with the package; it loads its model on the first call. */
export async function searchIndex(query: string, limit: number): Promise<SearchHit[]> {
  search ??= (import(pathToFileURL(join(skillDir(), "search.mjs")).href) as Promise<SearchModule>).catch((e) => {
    search = undefined; // try again on the next call instead of keeping the failure
    throw e;
  });
  return (await search).searchUseCases(query, limit);
}

/** Guide Markdown, or null when the id is unknown. */
export async function readGuide(id: string): Promise<string | null> {
  const g = guideIndex().get(id);
  if (!g) return null;
  return readFile(join(skillDir(), "guides", g.category, `${g.id}.md`), "utf8");
}
