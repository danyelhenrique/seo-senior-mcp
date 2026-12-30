import { searchGuides } from "./service.js";

/** Below this, a search hit is too loose to send the agent to it. */
const MIN_SIMILARITY = 0.75;

/**
 * Bridges SEO findings and the web guides: each finding (a Core Web Vital, a Lighthouse audit id from
 * seo_pagespeed, an issue code from seo_audit_page/seo_audit_site) maps to a topic, and each topic to
 * short search queries. Queries, not guide ids, so the mapping survives new guide versions.
 */

const TOPICS = {
  lcp: ["optimize image priority", "optimize preload priority"],
  inp: ["identify inp causes", "break up long tasks"],
  cls: ["calculate with intrinsic sizes", "visually stable font fallbacks"],
  ttfb: ["out of order html streaming", "improve next page load performance"],
  scripts: ["optimize script priority", "identify heavy scripts"],
  images: ["optimize image priority", "deliver optimized images"],
  fonts: ["visually stable font fallbacks"],
  "main-thread": ["break up long tasks", "schedule tasks by priority"],
  "client-rendering": ["out of order html streaming", "prerender next page"],
  accessibility: ["accessibility"],
  "color-contrast": ["contrast color function"],
  viewport: ["responsive layout viewport"],
} as const;
type Topic = keyof typeof TOPICS;

/** CrUX metric names and Lighthouse audit ids → topic. */
const BY_ID: Record<string, Topic> = {
  // Core Web Vitals (CrUX keys and short names)
  largest_contentful_paint_ms: "lcp", lcp: "lcp",
  interaction_to_next_paint: "inp", inp: "inp",
  cumulative_layout_shift_score: "cls", cls: "cls",
  experimental_time_to_first_byte: "ttfb", ttfb: "ttfb", first_contentful_paint_ms: "ttfb", fcp: "ttfb",
  // Lighthouse
  "largest-contentful-paint": "lcp", "largest-contentful-paint-element": "lcp", "prioritize-lcp-image": "lcp", "lcp-lazy-loaded": "lcp",
  "lcp-discovery-insight": "lcp", "lcp-phases-insight": "lcp", "uses-rel-preconnect": "lcp", "uses-rel-preload": "lcp",
  "cumulative-layout-shift": "cls", "layout-shifts": "cls", "cls-culprits-insight": "cls", "unsized-images": "cls", "non-composited-animations": "cls",
  "server-response-time": "ttfb", "document-latency-insight": "ttfb", redirects: "ttfb", "first-contentful-paint": "ttfb", "speed-index": "ttfb",
  "render-blocking-resources": "scripts", "render-blocking-insight": "scripts", "unused-javascript": "scripts", "legacy-javascript": "scripts",
  "third-party-summary": "scripts", "third-parties-insight": "scripts", "bootup-time": "scripts", "duplicated-javascript": "scripts",
  "total-blocking-time": "main-thread", "mainthread-work-breakdown": "main-thread", "long-tasks": "main-thread", "dom-size": "main-thread",
  "uses-responsive-images": "images", "modern-image-formats": "images", "offscreen-images": "images", "uses-optimized-images": "images",
  "efficient-animated-content": "images", "image-delivery-insight": "images",
  "font-display": "fonts", "font-display-insight": "fonts",
  "image-alt": "accessibility", "link-name": "accessibility", "button-name": "accessibility", label: "accessibility", "html-has-lang": "accessibility",
  "color-contrast": "color-contrast", "tap-targets": "viewport", viewport: "viewport",
  // seo_audit_page / seo_audit_site issue codes
  "img-size-missing": "cls", "img-alt-missing": "accessibility", "lang-missing": "accessibility",
  "slow-response": "ttfb", "client-rendered": "client-rendering", "viewport-missing": "viewport",
};

function topicOf(finding: string): Topic | undefined {
  const key = finding.trim().toLowerCase();
  for (const k of [key, key.replace(/[\s-]/g, "_")]) if (Object.hasOwn(BY_ID, k)) return BY_ID[k];
  return undefined;
}

/**
 * Web guides for SEO findings. Pass the Lighthouse ids from seo_pagespeed (opportunities, failedSeoAudits),
 * the CrUX metrics rated slow or average, or the issue codes from seo_audit_page.
 * Findings with no web-platform fix (titles, canonicals, sitemaps…) are listed as unmapped.
 */
export async function guidanceForFindings(findings: string[], projectDir?: string, perTopic = 2) {
  const byTopic = new Map<Topic, string[]>();
  const unmapped: string[] = [];
  for (const f of new Set(findings)) {
    const t = topicOf(f);
    if (!t) unmapped.push(f);
    else byTopic.set(t, [...(byTopic.get(t) ?? []), f]);
  }

  // Each query is written for one guide, so only its top hit counts; a guide may serve several topics
  const topics = [];
  for (const [topic, from] of byTopic) {
    const guides: { id: string; description: string; withheld?: string }[] = [];
    for (const q of TOPICS[topic]) {
      if (guides.length >= perTopic) break;
      const top = (await searchGuides(q, 1, projectDir)).results[0];
      if (!top || top.similarity < MIN_SIMILARITY || guides.some((g) => g.id === top.id)) continue;
      guides.push({ id: top.id, description: top.description, ...(top.withheld ? { withheld: top.withheld } : {}) });
    }
    topics.push({ topic, findings: from, guides });
  }
  const read = [...new Set(topics.flatMap((t) => t.guides.filter((g) => !g.withheld).map((g) => g.id)))];
  return {
    topics,
    read,
    unmapped,
    next: "Read the guides with web_guidance_get before changing the code, then re-run seo_pagespeed or seo_audit_page on the changed template.",
  };
}
