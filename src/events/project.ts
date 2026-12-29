/**
 * Lê o repositório do usuário: framework, renderização (SSR/SSG/SPA), TS ou JS, onde criar a pasta de eventos
 * e o que já existe de rastreamento. Não executa nada do projeto.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

export type Framework =
  | "next-app"
  | "next-pages"
  | "nuxt"
  | "sveltekit"
  | "astro"
  | "remix"
  | "react-router"
  | "tanstack-start"
  | "gatsby"
  | "angular"
  | "qwik"
  | "solid-start"
  | "vue"
  | "svelte"
  | "react"
  | "solid"
  | "preact"
  | "wordpress"
  | "shopify"
  | "laravel"
  | "django"
  | "rails"
  | "hugo"
  | "jekyll"
  | "static";

export const FRAMEWORK_INFO: Record<Framework, { label: string; rendering: string; family: "react" | "vue" | "svelte" | "astro" | "angular" | "other" | "vanilla" }> = {
  "next-app": { label: "Next.js (App Router)", rendering: "SSR/SSG + client navigation", family: "react" },
  "next-pages": { label: "Next.js (Pages Router)", rendering: "SSR/SSG + client navigation", family: "react" },
  nuxt: { label: "Nuxt", rendering: "SSR/SSG + client navigation", family: "vue" },
  sveltekit: { label: "SvelteKit", rendering: "SSR/SSG + client navigation", family: "svelte" },
  astro: { label: "Astro", rendering: "SSG/SSR, multi-page (view transitions optional)", family: "astro" },
  remix: { label: "Remix", rendering: "SSR + client navigation", family: "react" },
  "react-router": { label: "React Router (framework mode)", rendering: "SSR/SPA + client navigation", family: "react" },
  "tanstack-start": { label: "TanStack Start", rendering: "SSR + client navigation", family: "react" },
  gatsby: { label: "Gatsby", rendering: "SSG + client navigation", family: "react" },
  angular: { label: "Angular", rendering: "SPA or SSR (Angular SSR)", family: "angular" },
  qwik: { label: "Qwik City", rendering: "SSR + resumability", family: "other" },
  "solid-start": { label: "SolidStart", rendering: "SSR + client navigation", family: "other" },
  vue: { label: "Vue (Vite)", rendering: "SPA (client-side rendering)", family: "vue" },
  svelte: { label: "Svelte (Vite)", rendering: "SPA (client-side rendering)", family: "svelte" },
  react: { label: "React (Vite/CRA)", rendering: "SPA (client-side rendering)", family: "react" },
  solid: { label: "Solid (Vite)", rendering: "SPA (client-side rendering)", family: "other" },
  preact: { label: "Preact", rendering: "SPA (client-side rendering)", family: "react" },
  wordpress: { label: "WordPress", rendering: "Server-rendered (PHP)", family: "vanilla" },
  shopify: { label: "Shopify theme", rendering: "Server-rendered (Liquid)", family: "vanilla" },
  laravel: { label: "Laravel", rendering: "Server-rendered (Blade)", family: "vanilla" },
  django: { label: "Django", rendering: "Server-rendered (templates)", family: "vanilla" },
  rails: { label: "Ruby on Rails", rendering: "Server-rendered (ERB)", family: "vanilla" },
  hugo: { label: "Hugo", rendering: "Static (SSG)", family: "vanilla" },
  jekyll: { label: "Jekyll", rendering: "Static (SSG)", family: "vanilla" },
  static: { label: "Static HTML / vanilla JS", rendering: "Static", family: "vanilla" },
};

const IGNORE = new Set(["node_modules", ".git", ".next", ".nuxt", ".output", ".svelte-kit", ".astro", "dist", "build", "out", "coverage", "vendor", ".turbo", ".vercel", ".cache", "public/build", "storage", "__pycache__", "venv", ".venv", "tmp"]);
const CODE = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|html?|liquid|php|erb|blade\.php|njk|hbs)$/i;

/** Arquivos de código do projeto (limite para não varrer monorepos enormes). */
export function walk(dir: string, max = 4000): string[] {
  const out: string[] = [];
  const stack = [dir];
  while (stack.length && out.length < max) {
    const d = stack.pop()!;
    let entries: string[];
    try {
      entries = readdirSync(d);
    } catch {
      continue;
    }
    for (const name of entries) {
      if (IGNORE.has(name) || name.startsWith(".") && name !== ".storybook") continue;
      const p = join(d, name);
      let st;
      try {
        st = statSync(p);
      } catch {
        continue;
      }
      if (st.isDirectory()) stack.push(p);
      else if (CODE.test(name) && st.size < 500_000) out.push(p);
    }
  }
  return out;
}

const readJson = (p: string) => {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    return null;
  }
};

export interface ProjectInfo {
  dir: string;
  framework: Framework;
  label: string;
  rendering: string;
  typescript: boolean;
  srcDir: boolean;
  /** Pasta sugerida para o código de eventos (relativa ao projeto). */
  analyticsDir: string;
  existingAnalyticsDir: string | null;
  trackers: { name: string; files: string[] }[];
  packageManager: string | null;
}

export function detectFramework(dir: string): Framework {
  // Back-ends com front em React/Vue (Inertia, Vite) continuam sendo o back-end: o HTML sai do servidor
  if (existsSync(join(dir, "artisan"))) return "laravel";
  if (existsSync(join(dir, "manage.py"))) return "django";
  if (existsSync(join(dir, "config", "routes.rb"))) return "rails";
  const pkg = readJson(join(dir, "package.json"));
  const deps: Record<string, string> = { ...(pkg?.dependencies ?? {}), ...(pkg?.devDependencies ?? {}) };
  const has = (n: string) => n in deps;
  const any = (prefix: string) => Object.keys(deps).some((d) => d.startsWith(prefix));
  if (has("next")) return existsSync(join(dir, "app")) || existsSync(join(dir, "src", "app")) ? "next-app" : "next-pages";
  if (has("nuxt") || has("nuxt3")) return "nuxt";
  if (has("@sveltejs/kit")) return "sveltekit";
  if (has("astro")) return "astro";
  if (any("@remix-run/")) return "remix";
  if (has("@react-router/dev")) return "react-router";
  if (has("@tanstack/react-start") || has("@tanstack/start")) return "tanstack-start";
  if (has("gatsby")) return "gatsby";
  if (has("@angular/core")) return "angular";
  if (has("@builder.io/qwik-city") || has("@qwik.dev/router")) return "qwik";
  if (has("@solidjs/start") || has("solid-start")) return "solid-start";
  if (has("vue")) return "vue";
  if (has("svelte")) return "svelte";
  if (has("preact")) return "preact";
  if (has("solid-js")) return "solid";
  if (has("react")) return "react";
  if (existsSync(join(dir, "wp-config.php")) || existsSync(join(dir, "wp-content")) || existsSync(join(dir, "style.css")) && existsSync(join(dir, "functions.php"))) return "wordpress";
  if (existsSync(join(dir, "layout", "theme.liquid"))) return "shopify";
  if (["hugo.toml", "hugo.yaml", "hugo.json"].some((f) => existsSync(join(dir, f)))) return "hugo";
  if (existsSync(join(dir, "_config.yml"))) return "jekyll";
  return "static";
}

/** Onde a pasta de eventos fica, seguindo a convenção de cada framework. */
function analyticsDirFor(fw: Framework, dir: string): string {
  const src = existsSync(join(dir, "src"));
  switch (fw) {
    case "next-app":
    case "next-pages":
    case "gatsby":
    case "react":
    case "preact":
    case "solid":
    case "vue":
    case "svelte":
    case "qwik":
    case "solid-start":
    case "tanstack-start":
      return src ? "src/lib/analytics" : "lib/analytics";
    case "sveltekit":
    case "astro":
      return "src/lib/analytics";
    case "nuxt":
      return existsSync(join(dir, "app")) && !existsSync(join(dir, "app.vue")) ? "app/utils/analytics" : "utils/analytics";
    case "remix":
    case "react-router":
      return "app/lib/analytics";
    case "angular":
      return "src/app/analytics";
    case "wordpress":
      return existsSync(join(dir, "functions.php")) ? "assets/js/analytics" : "analytics";
    case "shopify":
      return "assets";
    case "laravel":
      return "resources/js/analytics";
    case "django":
      return "static/js/analytics";
    case "rails":
      return "app/javascript/analytics";
    case "hugo":
      // static/ é servido como está; assets/ só passa pelo Hugo Pipes
      return "static/js/analytics";
    case "jekyll":
      return "assets/js/analytics";
    default:
      return existsSync(join(dir, "public")) ? "public/analytics" : "analytics";
  }
}

const TRACKERS: [string, RegExp][] = [
  ["Google Tag Manager", /googletagmanager\.com\/gtm\.js|GTM-[A-Z0-9]{4,}|@next\/third-parties\/google.*GoogleTagManager|GoogleTagManager/],
  ["GA4 (gtag)", /googletagmanager\.com\/gtag\/js|gtag\(\s*['"]config['"]|G-[A-Z0-9]{6,}/],
  ["dataLayer.push", /dataLayer\.push\(/],
  ["gtag('event')", /gtag\(\s*['"]event['"]/],
  ["Meta Pixel", /fbq\(|connect\.facebook\.net/],
  ["TikTok Pixel", /ttq\.|analytics\.tiktok\.com/],
  ["Microsoft UET", /uetq|bat\.bing\.com/],
  ["Microsoft Clarity", /clarity\.ms|clarity\(/],
  ["PostHog", /posthog/],
  ["Plausible", /plausible/],
  ["Umami", /umami/],
  ["Segment", /analytics\.js\.segment|@segment\//],
  ["Hotjar", /hotjar/],
  ["Cookie consent (CMP)", /cookiebot|onetrust|cookieyes|usercentrics|klaro|cookieconsent|iubenda/i],
];

export function scanProject(dirInput: string): ProjectInfo {
  const dir = resolve(dirInput);
  if (!existsSync(dir)) throw new Error(`Project folder not found: ${dir}`);
  const framework = detectFramework(dir);
  const info = FRAMEWORK_INFO[framework];
  const files = walk(dir);
  const trackers = new Map<string, string[]>();
  let existingAnalyticsDir: string | null = null;
  for (const f of files) {
    const rel = relative(dir, f).replace(/\\/g, "/");
    let body: string;
    try {
      body = readFileSync(f, "utf8");
    } catch {
      continue;
    }
    // Pasta criada antes por esta ferramenta (Shopify usa nomes planos em assets/)
    if (!existingAnalyticsDir && /(^|\/)(analytics\/(index|track)|analytics-(index|track))\.(t|j)s$/.test(rel) && body.includes("seo-senior-mcp"))
      existingAnalyticsDir = rel.replace(/\/(analytics-)?(index|track)\.(t|j)s$/, "");
    for (const [name, re] of TRACKERS) if (re.test(body)) trackers.set(name, [...(trackers.get(name) ?? []), rel]);
  }
  const pm = existsSync(join(dir, "pnpm-lock.yaml"))
    ? "pnpm"
    : existsSync(join(dir, "yarn.lock"))
      ? "yarn"
      : existsSync(join(dir, "bun.lockb")) || existsSync(join(dir, "bun.lock"))
        ? "bun"
        : existsSync(join(dir, "package-lock.json"))
          ? "npm"
          : null;
  return {
    dir,
    framework,
    label: info.label,
    rendering: info.rendering,
    typescript: existsSync(join(dir, "tsconfig.json")),
    srcDir: existsSync(join(dir, "src")),
    analyticsDir: existingAnalyticsDir ?? analyticsDirFor(framework, dir),
    existingAnalyticsDir,
    trackers: [...trackers].map(([name, fs]) => ({ name, files: fs.slice(0, 8) })),
    packageManager: pm,
  };
}
