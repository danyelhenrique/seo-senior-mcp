import { baselineNote, gate, readPolicy } from "./policy.js";
import { guideIndex, packageInfo, readGuide, searchIndex } from "./source.js";

/** Public API of the guidance module, used by the MCP tools and by seo-map. */

const ATTRIBUTION = "Modern Web Guidance by the Chrome team (developer.chrome.com/docs/modern-web-guidance), CC-BY 4.0";

export function source() {
  return { name: "Modern Web Guidance", ...packageInfo(), license: "guides CC-BY 4.0, code Apache-2.0", attribution: ATTRIBUTION };
}

/** Guides for a 2–5 word task description, best first. Withheld guides are flagged, not hidden. */
export async function searchGuides(query: string, limit = 5, projectDir?: string) {
  const policy = readPolicy(projectDir);
  const hits = await searchIndex(query, limit);
  return {
    query,
    results: hits.map((h) => {
      const g = guideIndex().get(h.id);
      const withheld = g ? gate(g, policy) : null;
      return { ...h, ...(withheld ? { withheld } : {}) };
    }),
    next: hits.length ? "Call web_guidance_get with the ids that match the task." : "No match: rephrase with the HTML/CSS feature or UI component name.",
  };
}

/** Full Markdown of up to 5 guides, with the project's Baseline note; gated guides return only the reason. */
export async function getGuides(ids: string[], projectDir?: string) {
  const policy = readPolicy(projectDir);
  const note = baselineNote(policy);
  const guides = await Promise.all(
    ids.map(async (id) => {
      const g = guideIndex().get(id);
      if (!g) return { id, error: "Unknown guide id. Use web_guidance_search or web_guidance_list." };
      const withheld = gate(g, policy);
      if (withheld) return { id, withheld };
      return { id, category: g.category, featuresUsed: g.featuresUsed, markdown: note + (await readGuide(id)) };
    }),
  );
  return { policy: policy.file ? policy : null, guides, attribution: ATTRIBUTION };
}

/** Catalog, optionally filtered by category. */
export function listGuides(category?: string) {
  const all = [...guideIndex().values()];
  const categories = [...new Set(all.map((g) => g.category))].sort();
  if (category && !categories.includes(category)) throw new Error(`Unknown category "${category}". Categories: ${categories.join(", ")}.`);
  const guides = all
    .filter((g) => !category || g.category === category)
    .map((g) => ({ id: g.id, category: g.category, description: g.description }));
  return { source: source(), categories, ...(category ? { guides } : { count: all.length, hint: "Pass a category to list its guides." }) };
}
