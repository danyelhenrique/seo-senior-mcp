/**
 * Perfil do site no ar: tipo (loja, marketplace, blog, SaaS, landing page, portfólio…), framework/plataforma,
 * renderização (HTML do servidor ou só no navegador), ferramentas de medição instaladas e o checklist do tipo.
 */
import { fetchText, inspectPage, readRobots, sitemapUrls } from "./audit.js";
import { GUIDES, SITE_TYPES, eventsFor, type SiteType } from "../events/catalog.js";

const FINGERPRINTS: [string, RegExp][] = [
  ["Next.js", /\/_next\/static|__NEXT_DATA__|self\.__next_f/],
  ["Nuxt", /\/_nuxt\/|__NUXT__|data-nuxt/],
  ["SvelteKit", /\/_app\/immutable\/|data-sveltekit/],
  ["Astro", /astro-island|\/_astro\//],
  ["Gatsby", /___gatsby|\/page-data\//],
  ["Remix", /__remixContext/],
  ["React Router", /__reactRouterContext/],
  ["Angular", /ng-version=|ng-server-context/],
  ["Qwik", /q:container/],
  ["Vue", /data-v-[0-9a-f]{6,}|__VUE__/],
  ["WordPress", /\/wp-content\/|\/wp-includes\//],
  ["WooCommerce", /woocommerce/i],
  ["Shopify", /cdn\.shopify\.com|Shopify\.theme/],
  ["VTEX", /vtex(assets|img|commercestable)|vtex\.com/i],
  ["Nuvemshop", /nuvemshop|tiendanube/i],
  ["Magento", /Magento_|mage\/cookies|\/static\/version\d+\/frontend\//],
  ["Wix", /static\.parastorage\.com|wix\.com/],
  ["Webflow", /data-wf-page|webflow\.js/],
  ["Squarespace", /static1\.squarespace\.com/],
  ["Framer", /framerusercontent\.com|data-framer/],
  ["Drupal", /Drupal\.settings|\/sites\/default\/files/],
  ["Docusaurus", /docusaurus/i],
  ["Hugo", /<meta name="generator" content="Hugo/i],
  ["Jekyll", /<meta name="generator" content="Jekyll/i],
];

const TAGS: [string, RegExp][] = [
  ["Google Tag Manager", /googletagmanager\.com\/gtm\.js|GTM-[A-Z0-9]{4,}/],
  ["GA4 (gtag.js)", /googletagmanager\.com\/gtag\/js\?id=G-|gtag\(\s*['"]config['"]\s*,\s*['"]G-/],
  ["Google Ads", /AW-\d{6,}/],
  ["Meta Pixel", /connect\.facebook\.net\/[^"']+\/fbevents\.js|fbq\(\s*['"]init/],
  ["TikTok Pixel", /analytics\.tiktok\.com/],
  ["Microsoft UET", /bat\.bing\.com/],
  ["Microsoft Clarity", /clarity\.ms/],
  ["LinkedIn Insight", /snap\.licdn\.com/],
  ["Hotjar", /static\.hotjar\.com/],
  ["PostHog", /posthog/i],
  ["Plausible", /plausible\.io/],
  ["Umami", /umami/i],
  ["Cookie consent (CMP)", /cookiebot|onetrust|cookieyes|usercentrics|cookie-script|iubenda|klaro/i],
];

/** HTML vazio esperando o JavaScript montar a página: buscadores e robôs de IA podem não ver o conteúdo. */
function renderingOf(html: string, words: number) {
  const shell = /<div id="(root|app|__next|__nuxt|svelte|q-app)"[^>]*>\s*<\/div>/i.test(html);
  if (shell && words < 80) return { mode: "client-side (CSR)", risk: "Content only appears after JavaScript runs. Google renders it later (and less reliably); most AI crawlers and social previews do not run JavaScript. Prefer SSR/SSG or prerendering for public pages." };
  if (words < 30) return { mode: "unclear", risk: "Very little text in the server HTML; check that the main content is rendered on the server." };
  return { mode: "server-rendered (SSR/SSG)", risk: null };
}

const PATTERNS: Record<SiteType, { paths?: RegExp; text?: RegExp; schema?: RegExp }> = {
  ecommerce: {
    paths: /\/(products?|produtos?|p|item|shop|loja|cart|carrinho|checkout|collections?)\b/i,
    text: /add to cart|adicionar ao carrinho|comprar agora|buy now|frete gr[aá]tis|free shipping|em at[eé] \d+x/i,
    schema: /^(Product|Offer|AggregateOffer|ProductGroup)$/,
  },
  marketplace: {
    paths: /\/(sellers?|vendedor(es)?|lojas?\/|stores?\/|anuncios?|listings?)\b/i,
    text: /sold by|vendido (e entregue )?por|sell on|venda (no|na|seus)|seja um vendedor|become a seller|anuncie (gr[aá]tis|aqui)|vendedores parceiros/i,
  },
  blog: { paths: /\/(blog|posts?|artigos?|news|noticias|article)\b/i, schema: /^(BlogPosting|Article|NewsArticle)$/ },
  saas: {
    paths: /\/(pricing|precos|planos|plans|features|funcionalidades|integrations|integracoes|signup|login|app)\b/i,
    text: /free trial|teste gr[aá]tis|start for free|comece gr[aá]tis|sign up|criar conta|per month|\/m[eê]s|por usu[aá]rio|per user/i,
    schema: /^(SoftwareApplication|WebApplication|MobileApplication)$/,
  },
  landing_page: {},
  portfolio: {
    paths: /\/(projects?|projetos?|portfolio|work|trabalhos|cases)\b/i,
    // Só o texto da home: "Portfólio" num link da página Sobre ou "desenvolvedor" num blog técnico não fazem um portfólio
    text: /my work|meus trabalhos|selected work|trabalhos selecionados|hire me|me contrate|available for (freelance|work)|dispon[ií]vel para (projetos|freelas?)/i,
    schema: /^(Person|ProfilePage)$/,
  },
  local_business: {
    text: /como chegar|get directions|hor[aá]rio de funcionamento|opening hours|agende (sua|uma)|book (an )?appointment|card[aá]pio|nosso endere[cç]o|our address/i,
    schema: /^(LocalBusiness|Restaurant|Dentist|MedicalClinic|LegalService|Store|AutoRepair|BeautySalon|HairSalon|HealthAndBeautyBusiness|RealEstateAgent|Physician|Hotel|FoodEstablishment)$/,
  },
  services: {
    paths: /\/(servicos|services|solucoes|solutions|orcamento|quote|contato|contact)\b/i,
    text: /solicite (um )?or[cç]amento|request a quote|fale com (um especialista|a gente)|get a quote|consultoria|consulting|nossos servi[cç]os|our services/i,
    schema: /^(ProfessionalService|Service)$/,
  },
  institutional: { paths: /\/(sobre|about|empresa|company|institucional|quem-somos|carreiras|careers|imprensa|press)\b/i, schema: /^(Organization|Corporation)$/ },
  docs: { paths: /\/(docs|documentation|guides?|reference|api)\b/i, text: /documentation|documenta[cç][aã]o|getting started|api reference/i, schema: /^TechArticle$/ },
};

export async function profileSite(siteUrl: string, samplePages = 6) {
  const origin = new URL(siteUrl).origin;
  const { res, body: html } = await fetchText(origin + "/");
  const home = await inspectPage(origin + "/");
  const headers = Object.fromEntries(["server", "x-powered-by", "x-generator", "via", "cf-cache-status", "x-vercel-cache", "x-nextjs-cache"].map((h) => [h, res.headers.get(h)]).filter(([, v]) => v));
  const headerText = JSON.stringify(headers);
  const platforms = FINGERPRINTS.filter(([, re]) => re.test(html) || re.test(headerText)).map(([n]) => n);
  const tags = TAGS.filter(([, re]) => re.test(html)).map(([n]) => n);
  const ids = {
    gtm: [...new Set(html.match(/GTM-[A-Z0-9]{4,}/g) ?? [])],
    ga4: [...new Set(html.match(/G-[A-Z0-9]{6,12}\b/g) ?? [])].slice(0, 5),
  };

  const robots = await readRobots(origin);
  const sitemap = robots.sitemaps[0] ?? `${origin}/sitemap.xml`;
  const urls = await sitemapUrls(sitemap, 2000).catch(() => [] as string[]);
  const paths = urls.map((u) => new URL(u).pathname);

  // Amostra: páginas de tipos diferentes de caminho, não só as primeiras do sitemap
  const byPrefix = new Map<string, string>();
  for (const u of urls) {
    const seg = new URL(u).pathname.split("/").filter(Boolean);
    const key = seg.length > 1 ? seg.slice(0, -1).join("/") : seg[0] ?? "";
    if (!byPrefix.has(key)) byPrefix.set(key, u);
  }
  const sample = [...byPrefix.values()].filter((u) => new URL(u).pathname !== "/").slice(0, samplePages);
  const pages = (await Promise.all(sample.map((u) => inspectPage(u).catch(() => null)))).filter((p): p is NonNullable<typeof p> => !!p);
  const all = [home, ...pages];
  const schemaTypes = [...new Set(all.flatMap((p) => p.audit.jsonLd.types))];
  const text = all.map((p) => p.text.slice(0, 20000)).join("\n");
  const homeText = home.text.slice(0, 20000);

  const scores = SITE_TYPES.map((type) => {
    const pat = PATTERNS[type];
    const evidence: string[] = [];
    let score = 0;
    if (pat.paths) {
      const hits = paths.filter((p) => pat.paths!.test(p)).length;
      if (hits) {
        score += Math.min(4, 1 + Math.log2(hits));
        evidence.push(`${hits} sitemap URLs like ${paths.find((p) => pat.paths!.test(p))}`);
      }
    }
    if (pat.text) {
      const m = (type === "portfolio" ? homeText : text).match(pat.text);
      if (m) {
        score += 2;
        evidence.push(`text: "${m[0]}"`);
      }
    }
    if (pat.schema) {
      const s = schemaTypes.filter((t) => pat.schema!.test(t));
      if (s.length) {
        score += 4;
        evidence.push(`structured data: ${s.join(", ")}`);
      }
    }
    return { type, score, evidence };
  });
  const get = (t: SiteType) => scores.find((s) => s.type === t)!;
  const shop = ["Shopify", "WooCommerce", "VTEX", "Nuvemshop", "Magento"].filter((p) => platforms.includes(p));
  if (shop.length) {
    get("ecommerce").score += 4;
    get("ecommerce").evidence.push(`platform: ${shop.join(", ")}`);
  }
  // Marketplace = loja + sinais de vendedores
  if (get("marketplace").score && get("ecommerce").score >= 3) get("marketplace").score += 2;
  else get("marketplace").score = Math.min(get("marketplace").score, 1);
  if (platforms.includes("Docusaurus")) get("docs").score += 4;
  // Blog: a maior parte do sitemap são posts. Person/ProfilePage num blog é o autor, não um portfólio
  const blogShare = urls.length ? paths.filter((p) => PATTERNS.blog.paths!.test(p)).length / urls.length : 0;
  if (blogShare >= 0.3) {
    get("blog").score += 3;
    get("blog").evidence.push(`${Math.round(blogShare * 100)}% of the sitemap are posts`);
  }
  const blogSchema = schemaTypes.some((t) => PATTERNS.blog.schema!.test(t));
  const pf = get("portfolio");
  if ((blogSchema || blogShare >= 0.3) && pf.evidence.some((e) => e.startsWith("structured data"))) {
    pf.score -= 4;
    pf.evidence = pf.evidence.filter((e) => !e.startsWith("structured data"));
    pf.evidence.push("Person/ProfilePage ignored: the site has articles (author markup)");
  }
  // Landing page: poucas URLs e formulário/CTA na home
  const forms = (html.match(/<form\b/gi) ?? []).length;
  if (urls.length <= 5) {
    const lp = get("landing_page");
    lp.score += 3 + (forms ? 2 : 0);
    lp.evidence.push(`${urls.length} URLs in the sitemap`, ...(forms ? [`${forms} form(s) on the home page`] : []));
  }
  // Site institucional é o "resto": só ganha se nada mais forte aparecer
  const strongest = Math.max(...scores.filter((s) => s.type !== "institutional").map((s) => s.score));
  if (strongest >= 4) get("institutional").score = Math.min(get("institutional").score, 2);

  const ranked = scores.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  const primary = ranked[0]?.type ?? "institutional";
  const types = ranked.filter((s) => s.score >= Math.max(3, (ranked[0]?.score ?? 0) * 0.5)).map((s) => s.type);
  if (!types.length) types.push(primary);

  const guide = GUIDES[primary];
  const missingSchema = guide.schema.filter((s) => {
    const first = s.split(/[\s(,]/)[0];
    return !schemaTypes.some((t) => t === first || (first === "LocalBusiness" && PATTERNS.local_business.schema!.test(t)));
  });
  const rendering = all.map((p) => ({ url: p.audit.url, ...renderingOf(p === home ? html : "", p.audit.wordCount) }));

  return {
    url: origin,
    siteType: { primary, all: types, scores: ranked.slice(0, 5) },
    platform: platforms.length ? platforms : ["unknown"],
    rendering: {
      home: renderingOf(html, home.audit.wordCount),
      clientRenderedPages: rendering.filter((r) => r.mode.startsWith("client")).map((r) => r.url),
    },
    measurement: { tags, ids, missing: ["Google Tag Manager", "GA4 (gtag.js)"].every((t) => !tags.includes(t)) ? "No Google Tag Manager or GA4 found on the home page." : undefined },
    structuredData: { found: schemaTypes, expectedForType: guide.schema, likelyMissing: missingSchema },
    pagesSampled: all.map((p) => p.audit.url),
    sitemapUrls: urls.length,
    checklist: types.flatMap((t) => GUIDES[t].checklist.map((c) => `[${GUIDES[t].label}] ${c}`)),
    suggestedEvents: eventsFor(types).map((e) => ({ name: e.name, keyEvent: !!e.keyEvent })),
    headers,
    note: "Type detection is a heuristic from URLs, text and structured data: confirm it with the user before planning.",
  };
}
