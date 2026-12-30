/**
 * Catálogo de eventos por tipo de site.
 * Base: eventos recomendados do GA4 (support.google.com/analytics/answer/9267735 e a referência de eventos gtag),
 * mais alguns eventos próprios comuns (contato por WhatsApp/telefone, newsletter) marcados como "custom".
 */

export const SITE_TYPES = [
  "ecommerce",
  "marketplace",
  "blog",
  "saas",
  "landing_page",
  "portfolio",
  "local_business",
  "services",
  "institutional",
  "docs",
] as const;
export type SiteType = (typeof SITE_TYPES)[number];

export interface ParamDef {
  /** Tipo TypeScript do parâmetro no events.ts gerado. */
  type: string;
  required?: boolean;
  doc?: string;
}

export interface EventDef {
  name: string;
  source: "ga4" | "custom";
  description: string;
  when: string;
  params: Record<string, ParamDef>;
  ecommerce?: boolean;
  /** Sugestão de key event (conversão) no GA4. */
  keyEvent?: boolean;
  /** Parâmetros próprios que precisam de dimensão personalizada no GA4 para aparecer nos relatórios. */
  customDimensions?: string[];
  /** Pistas para achar no repositório onde disparar o evento. */
  hooks: RegExp;
}

const money = { currency: { type: "string", doc: "ISO 4217; defaults to config.currency" }, value: { type: "number" } } satisfies Record<string, ParamDef>;
const items = { items: { type: "Item[]", required: true } } satisfies Record<string, ParamDef>;
const list = { item_list_id: { type: "string" }, item_list_name: { type: "string" } } satisfies Record<string, ParamDef>;
const promo = {
  creative_name: { type: "string" },
  creative_slot: { type: "string" },
  promotion_id: { type: "string" },
  promotion_name: { type: "string" },
} satisfies Record<string, ParamDef>;

const E = (d: EventDef) => d;

export const EVENTS: Record<string, EventDef> = {
  // ---------- Ecommerce (GA4 "online sales") ----------
  view_item_list: E({
    name: "view_item_list", source: "ga4", ecommerce: true,
    description: "A list of products was shown (category, search results, related products).",
    when: "When a category/listing page or a product carousel renders.",
    params: { ...list, ...items, currency: money.currency },
    hooks: /categor|collection|colecao|listing|product-?list|ProductGrid|plp|\/c\//i,
  }),
  select_item: E({
    name: "select_item", source: "ga4", ecommerce: true,
    description: "A product was chosen from a list.",
    when: "On click of a product card in a list.",
    params: { ...list, ...items },
    hooks: /ProductCard|product-?card|productTile|onProductClick/i,
  }),
  view_item: E({
    name: "view_item", source: "ga4", ecommerce: true,
    description: "A product detail page was viewed.",
    when: "When the product page renders (client side), with price and variant.",
    params: { ...money, ...items },
    hooks: /product.?(page|detail|view)|ProductDetail|pdp|\[(slug|handle|productId)\]|produto/i,
  }),
  add_to_wishlist: E({
    name: "add_to_wishlist", source: "ga4", ecommerce: true,
    description: "A product was saved to the wishlist.",
    when: "After the wishlist accepts the item.",
    params: { ...money, ...items },
    hooks: /wishlist|favorit|lista.?de.?desejo/i,
  }),
  add_to_cart: E({
    name: "add_to_cart", source: "ga4", ecommerce: true,
    description: "A product was added to the cart.",
    when: "After the cart accepts the item (not on button press only).",
    params: { ...money, ...items },
    hooks: /add.?to.?cart|addToCart|addItem|adicionar.?ao.?carrinho|cartAdd|useCart/i,
  }),
  remove_from_cart: E({
    name: "remove_from_cart", source: "ga4", ecommerce: true,
    description: "A product was removed from the cart.",
    when: "After the cart removes the item.",
    params: { ...money, ...items },
    hooks: /remove.?from.?cart|removeItem|removeFromCart|remover/i,
  }),
  view_cart: E({
    name: "view_cart", source: "ga4", ecommerce: true,
    description: "The cart was viewed.",
    when: "When the cart page or drawer opens.",
    params: { ...money, ...items },
    hooks: /cart.?(page|drawer|view)|CartDrawer|MiniCart|carrinho/i,
  }),
  begin_checkout: E({
    name: "begin_checkout", source: "ga4", ecommerce: true, keyEvent: false,
    description: "Checkout started.",
    when: "When the first checkout step renders.",
    params: { ...money, coupon: { type: "string" }, ...items },
    hooks: /checkout|finalizar.?compra|begin.?checkout/i,
  }),
  add_shipping_info: E({
    name: "add_shipping_info", source: "ga4", ecommerce: true,
    description: "Shipping details were submitted.",
    when: "After the shipping step is accepted.",
    params: { ...money, coupon: { type: "string" }, shipping_tier: { type: "string" }, ...items },
    hooks: /shipping|frete|entrega|delivery/i,
  }),
  add_payment_info: E({
    name: "add_payment_info", source: "ga4", ecommerce: true,
    description: "Payment details were submitted.",
    when: "After the payment step is accepted.",
    params: { ...money, coupon: { type: "string" }, payment_type: { type: "string" }, ...items },
    hooks: /payment|pagamento|pix|boleto|credit.?card/i,
  }),
  purchase: E({
    name: "purchase", source: "ga4", ecommerce: true, keyEvent: true,
    description: "An order was completed.",
    when: "Once, on the order confirmation page (guard against reloads with the transaction_id).",
    params: {
      transaction_id: { type: "string", required: true },
      ...money,
      value: { type: "number", required: true },
      coupon: { type: "string" },
      shipping: { type: "number" },
      tax: { type: "number" },
      customer_type: { type: '"new" | "returning"' },
      ...items,
    },
    hooks: /order.?(confirm|success|complete)|thank.?you|obrigado|pedido.?(confirmado|realizado)|purchase|checkout.?success/i,
  }),
  refund: E({
    name: "refund", source: "ga4", ecommerce: true,
    description: "An order was refunded (usually sent from the server with Measurement Protocol).",
    when: "When a refund is issued.",
    params: { transaction_id: { type: "string", required: true }, ...money, coupon: { type: "string" }, shipping: { type: "number" }, tax: { type: "number" }, items: { type: "Item[]" } },
    hooks: /refund|reembolso|estorno/i,
  }),
  view_promotion: E({
    name: "view_promotion", source: "ga4", ecommerce: true,
    description: "An internal promotion (banner) was shown.",
    when: "When the banner is visible.",
    params: { ...promo, ...items },
    hooks: /banner|promo|hero|carousel/i,
  }),
  select_promotion: E({
    name: "select_promotion", source: "ga4", ecommerce: true,
    description: "An internal promotion was clicked.",
    when: "On banner click.",
    params: { ...promo, items: { type: "Item[]" } },
    hooks: /banner|promo|hero|carousel/i,
  }),

  // ---------- Todos os sites ----------
  search: E({
    name: "search", source: "ga4",
    description: "Site search.",
    when: "When search results are shown.",
    params: { search_term: { type: "string", required: true } },
    hooks: /search|busca|pesquis|SearchBar|query/i,
  }),
  sign_up: E({
    name: "sign_up", source: "ga4",
    description: "An account was created.",
    when: "After the account is created.",
    params: { method: { type: "string", doc: "e.g. email, google" }, account_type: { type: "string", doc: "e.g. buyer, seller" } },
    customDimensions: ["account_type"],
    hooks: /sign.?up|register|signup|cadastr|criar.?conta/i,
  }),
  login: E({
    name: "login", source: "ga4",
    description: "A user signed in.",
    when: "After a successful sign-in.",
    params: { method: { type: "string" } },
    hooks: /login|sign.?in|signin|entrar|auth/i,
  }),
  share: E({
    name: "share", source: "ga4",
    description: "Content was shared.",
    when: "On share button click or Web Share API success.",
    params: { method: { type: "string" }, content_type: { type: "string" }, item_id: { type: "string" } },
    hooks: /share|compartilh|navigator\.share/i,
  }),
  select_content: E({
    name: "select_content", source: "ga4",
    description: "A piece of content or a call to action was chosen (project, plan, related post, CTA).",
    when: "On click.",
    params: { content_type: { type: "string" }, content_id: { type: "string", doc: "must contain a non-numeric character" } },
    hooks: /cta|related|card|tab|accordion/i,
  }),
  generate_lead: E({
    name: "generate_lead", source: "ga4", keyEvent: true,
    description: "A visitor sent their contact details (form, quote request).",
    when: "After the server accepts the form, not on submit click.",
    params: { ...money, lead_source: { type: "string" }, form_id: { type: "string" } },
    customDimensions: ["form_id"],
    hooks: /onSubmit|handleSubmit|<form|form.?action|useForm|contact.?form|orcamento|quote|lead/i,
  }),
  qualify_lead: E({
    name: "qualify_lead", source: "ga4",
    description: "Sales qualified the lead (usually from the CRM, server side).",
    when: "When the CRM marks the lead as qualified.",
    params: { ...money },
    hooks: /crm|qualif/i,
  }),
  close_convert_lead: E({
    name: "close_convert_lead", source: "ga4",
    description: "The lead became a customer (usually from the CRM, server side).",
    when: "When the deal is won.",
    params: { ...money },
    hooks: /crm|deal|won/i,
  }),
  tutorial_begin: E({
    name: "tutorial_begin", source: "ga4",
    description: "Onboarding started.",
    when: "First onboarding step.",
    params: {},
    hooks: /onboarding|tutorial|welcome|getting.?started/i,
  }),
  tutorial_complete: E({
    name: "tutorial_complete", source: "ga4", keyEvent: false,
    description: "Onboarding finished.",
    when: "Last onboarding step.",
    params: {},
    hooks: /onboarding|tutorial|welcome|getting.?started/i,
  }),

  // ---------- Próprios (custom), com equivalente nos pixels quando existe ----------
  contact: E({
    name: "contact", source: "custom", keyEvent: true,
    description: "A visitor started a conversation (WhatsApp, phone, e-mail, chat).",
    when: "On click of wa.me / tel: / mailto: links or the chat button.",
    params: { method: { type: '"whatsapp" | "phone" | "email" | "chat" | "form"', required: true }, location: { type: "string", doc: "where on the page, e.g. header, footer, product" } },
    customDimensions: ["method", "location"],
    hooks: /wa\.me|whatsapp|tel:|mailto:|intercom|crisp|tawk|chat/i,
  }),
  schedule: E({
    name: "schedule", source: "custom", keyEvent: true,
    description: "An appointment or demo was booked.",
    when: "After the booking is confirmed (Calendly, Cal.com or own form).",
    params: { ...money, method: { type: "string", doc: "e.g. calendly, form" } },
    hooks: /calendly|cal\.com|booking|agendar|agendamento|appointment|schedule|demo/i,
  }),
  start_trial: E({
    name: "start_trial", source: "custom", keyEvent: true,
    description: "A free trial started.",
    when: "After the trial account is active.",
    params: { ...money, plan: { type: "string" } },
    customDimensions: ["plan"],
    hooks: /trial|teste.?gr[aá]tis|free.?plan/i,
  }),
  newsletter_signup: E({
    name: "newsletter_signup", source: "custom", keyEvent: true,
    description: "A visitor subscribed to the newsletter.",
    when: "After the e-mail provider confirms (or accepts) the subscription.",
    params: { location: { type: "string" } },
    hooks: /newsletter|subscribe|inscrev|assin(e|ar)|mailchimp|convertkit|beehiiv|substack/i,
  }),
  find_location: E({
    name: "find_location", source: "custom",
    description: "A visitor asked for directions or opened the map.",
    when: "On click of a maps/directions link.",
    params: { location_id: { type: "string" } },
    hooks: /maps\.google|google\.com\/maps|waze|como.?chegar|directions/i,
  }),
  submit_application: E({
    name: "submit_application", source: "custom", keyEvent: true,
    description: "A job or program application was sent.",
    when: "After the application is accepted.",
    params: { content_id: { type: "string", doc: "job or program id" } },
    hooks: /career|carreira|vaga|jobs?|apply|candidat/i,
  }),
  content_feedback: E({
    name: "content_feedback", source: "custom",
    description: "A reader rated the page (\"Was this helpful?\").",
    when: "On feedback click.",
    params: { helpful: { type: "boolean", required: true }, content_id: { type: "string" } },
    customDimensions: ["helpful"],
    hooks: /feedback|helpful|útil|was.?this/i,
  }),
  copy_code: E({
    name: "copy_code", source: "custom",
    description: "A code sample was copied.",
    when: "On copy button click.",
    params: { language: { type: "string" } },
    customDimensions: ["language"],
    hooks: /copy|clipboard|copiar/i,
  }),
};

export interface TypeGuide {
  label: string;
  events: string[];
  /** Dados estruturados que o Google espera para esse tipo. */
  schema: string[];
  checklist: string[];
}

export const GUIDES: Record<SiteType, TypeGuide> = {
  ecommerce: {
    label: "Online store",
    events: ["view_item_list", "select_item", "view_item", "add_to_wishlist", "add_to_cart", "remove_from_cart", "view_cart", "begin_checkout", "add_shipping_info", "add_payment_info", "purchase", "view_promotion", "select_promotion", "search", "sign_up", "login", "contact"],
    schema: ["Product with offers (price, priceCurrency, availability)", "AggregateRating/Review when real reviews exist", "BreadcrumbList", "Organization (with logo) on the home page", "MerchantReturnPolicy and OfferShippingDetails for merchant listings"],
    checklist: [
      "Product pages: unique title (product + main attribute + brand), description with price/benefit, Product JSON-LD rendered in the server HTML",
      "Variants: one canonical URL per product, or per variant when variants are searched separately (color/size)",
      "Faceted navigation and sort/filter parameters: canonical to the clean category, or noindex, and keep them out of the sitemap",
      "Out of stock: keep the page (200) with availability OutOfStock; discontinued: 301 to the closest product or category",
      "Category pages need unique text above or below the grid; paginated pages self-canonical (not to page 1)",
      "Google Merchant Center free listings: product feed or structured data; keep price and availability in sync",
      "Images: descriptive file names and alt, several angles, at least 800 px wide",
      "Internal search results pages: noindex",
    ],
  },
  marketplace: {
    label: "Marketplace",
    events: ["view_item_list", "select_item", "view_item", "add_to_wishlist", "add_to_cart", "remove_from_cart", "view_cart", "begin_checkout", "add_payment_info", "purchase", "search", "sign_up", "login", "contact", "generate_lead"],
    schema: ["Product with offers including seller (Organization or Person)", "AggregateOffer when several sellers offer the same product", "BreadcrumbList", "Organization or Person for seller pages"],
    checklist: [
      "Same product from many sellers: one canonical product page with AggregateOffer, not one indexable page per seller",
      "Seller/store pages: index only sellers with enough products and unique content; thin stores noindex",
      "Send the seller in GA4 items as affiliation to compare sellers' revenue",
      "Listings that expire (ads, used items): 404/410 or 301 to the category, and drop them from the sitemap quickly",
      "User-generated text: moderate, and use rel=ugc on user links",
      "Location pages (city + category) only where there is real inventory, to avoid doorway pages",
      "Separate sign_up by account_type (buyer, seller) to measure both sides of the marketplace",
    ],
  },
  blog: {
    label: "Blog / media",
    events: ["newsletter_signup", "search", "share", "select_content", "sign_up", "contact"],
    schema: ["BlogPosting or NewsArticle (headline, image, datePublished, dateModified, author with url)", "Person pages for authors", "BreadcrumbList", "FAQPage only for real Q&A content"],
    checklist: [
      "Each post: one topic and one intent; title with the main query; meta description that promises the answer",
      "Author box with bio and link to an author page (E-E-A-T); visible publish and update dates",
      "Update top posts instead of writing near-duplicates; merge cannibalizing posts with 301",
      "Category and tag pages: unique intro text, or noindex for thin tags",
      "Internal links from new posts to pillar pages and back",
      "RSS feed, and news sitemap if the site publishes news",
    ],
  },
  saas: {
    label: "SaaS / app",
    events: ["sign_up", "login", "start_trial", "tutorial_begin", "tutorial_complete", "view_item_list", "view_item", "begin_checkout", "purchase", "generate_lead", "schedule", "select_content", "search"],
    schema: ["SoftwareApplication (name, applicationCategory, operatingSystem, offers)", "Organization with logo and sameAs", "FAQPage on pricing when it is real Q&A", "BreadcrumbList on docs and blog"],
    checklist: [
      "Pricing page indexable and server-rendered, with plans in text (not only images)",
      "Feature, use-case, integration and comparison (X vs Y, alternatives to X) pages for bottom-of-funnel queries",
      "App routes (/app, /dashboard, login) noindex and out of the sitemap",
      "Treat plans as GA4 items (item_id = plan, item_variant = monthly/yearly) in begin_checkout and purchase",
      "Send trial-to-paid and churn from the server (Measurement Protocol) so GA4 sees the real conversion",
    ],
  },
  landing_page: {
    label: "Landing page",
    events: ["generate_lead", "contact", "schedule", "select_content"],
    schema: ["Organization or LocalBusiness", "Product/Service or Event when the page sells one", "FAQPage for real Q&A"],
    checklist: [
      "One clear H1 with the offer and the main query; CTA above the fold",
      "Fast LCP on mobile (the hero image is usually the LCP element: preload it, serve AVIF/WebP)",
      "Paid-traffic variants (A/B, campaign copies) canonical to the main version or noindex",
      "Fire generate_lead only after the form succeeds and mark it as a key event; import it into Google Ads",
      "Keep UTM parameters out of canonical URLs",
    ],
  },
  portfolio: {
    label: "Portfolio / personal site",
    events: ["contact", "generate_lead", "select_content", "share", "newsletter_signup"],
    schema: ["Person (name, jobTitle, image, sameAs to GitHub/LinkedIn) on the home and about pages", "CreativeWork or SoftwareSourceCode for projects", "ProfilePage for the about page"],
    checklist: [
      "Title with name + role (e.g. 'Ana Lima: UX designer in São Paulo')",
      "One page per project with problem, role, result and images with alt, instead of only a grid",
      "Consistent name and links across GitHub, LinkedIn and the site (sameAs) to win the name's knowledge panel",
      "Contact (WhatsApp/e-mail/form) tracked as key events",
    ],
  },
  local_business: {
    label: "Local business",
    events: ["contact", "schedule", "find_location", "generate_lead"],
    schema: ["LocalBusiness subtype (Restaurant, Dentist, LegalService…) with address, geo, telephone, openingHoursSpecification, priceRange", "Review/AggregateRating only for reviews collected on the site"],
    checklist: [
      "Google Business Profile complete and the same name, address and phone (NAP) on the site",
      "One page per location and per main service, with city in title and H1",
      "Click-to-call and WhatsApp links tracked as contact (key event)",
      "Embedded map and directions link (find_location)",
      "Collect reviews on Google Business Profile",
    ],
  },
  services: {
    label: "Services / lead generation",
    events: ["generate_lead", "contact", "schedule", "select_content", "qualify_lead", "close_convert_lead"],
    schema: ["Organization or ProfessionalService", "Service per service page", "FAQPage for real Q&A", "BreadcrumbList"],
    checklist: [
      "One page per service (and per city if the business serves several), with cases and proof",
      "Quote/contact form fires generate_lead only on success; send qualify_lead and close_convert_lead from the CRM to optimize ads for real customers",
      "Case studies with numbers rank for '<service> for <industry>' queries",
    ],
  },
  institutional: {
    label: "Corporate / institutional site",
    events: ["contact", "generate_lead", "search", "submit_application", "newsletter_signup"],
    schema: ["Organization with logo, sameAs, contactPoint", "WebSite with SearchAction when there is site search", "JobPosting for open positions"],
    checklist: [
      "Brand query: title and description of the home page, sitelinks-friendly navigation",
      "Careers: JobPosting structured data to appear in Google for Jobs",
      "Press/news section with dated articles",
    ],
  },
  docs: {
    label: "Documentation",
    events: ["search", "content_feedback", "copy_code", "select_content", "sign_up"],
    schema: ["TechArticle or Article", "BreadcrumbList", "SoftwareApplication or SoftwareSourceCode where relevant"],
    checklist: [
      "Stable URLs per version; canonical to the latest version for old versions, or noindex",
      "One question per page with the error message or task in the title",
      "llms.txt and Markdown versions: AI assistants read docs heavily",
      "Search terms without results (search with 0 results) as a content backlog",
    ],
  },
};

/** Eventos sugeridos para um ou mais tipos (sem repetir, na ordem do primeiro tipo). */
export function eventsFor(types: SiteType[]): EventDef[] {
  const names = [...new Set(types.flatMap((t) => GUIDES[t].events))];
  return names.map((n) => EVENTS[n]).filter(Boolean);
}
