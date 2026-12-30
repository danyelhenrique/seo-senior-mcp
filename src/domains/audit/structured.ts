/**
 * Validação do JSON-LD contra os campos que o Google exige (required) e recomenda para cada
 * resultado rico (developers.google.com/search/docs/appearance/structured-data). Não substitui
 * o Rich Results Test, mas pega os erros comuns sem sair do terminal.
 */
export interface LdIssue {
  severity: "error" | "warning";
  type: string;
  message: string;
}

type Node = Record<string, unknown>;

/** campo obrigatório / recomendado por tipo; "a|b" = um dos dois basta */
const RULES: Record<string, { required: string[]; recommended: string[] }> = {
  Article: { required: ["headline"], recommended: ["image", "datePublished", "dateModified", "author", "publisher"] },
  BlogPosting: { required: ["headline"], recommended: ["image", "datePublished", "dateModified", "author", "publisher"] },
  NewsArticle: { required: ["headline"], recommended: ["image", "datePublished", "dateModified", "author", "publisher"] },
  BreadcrumbList: { required: ["itemListElement"], recommended: [] },
  FAQPage: { required: ["mainEntity"], recommended: [] },
  Product: { required: ["name", "offers|review|aggregateRating"], recommended: ["image", "description", "brand", "sku"] },
  Organization: { required: [], recommended: ["name", "url", "logo", "sameAs"] },
  Person: { required: ["name"], recommended: ["url", "sameAs", "jobTitle"] },
  WebSite: { required: ["name", "url"], recommended: ["potentialAction"] },
  Event: { required: ["name", "startDate", "location"], recommended: ["endDate", "image", "description", "offers", "organizer"] },
  Recipe: { required: ["name", "image"], recommended: ["author", "datePublished", "description", "recipeIngredient", "recipeInstructions", "totalTime"] },
  VideoObject: { required: ["name", "thumbnailUrl", "uploadDate"], recommended: ["description", "duration", "contentUrl|embedUrl"] },
  SoftwareApplication: { required: ["name", "offers"], recommended: ["aggregateRating|review", "operatingSystem", "applicationCategory"] },
  JobPosting: { required: ["title", "description", "datePosted", "hiringOrganization", "jobLocation|applicantLocationRequirements"], recommended: ["validThrough", "employmentType", "baseSalary"] },
  LocalBusiness: { required: ["name", "address"], recommended: ["telephone", "openingHoursSpecification", "geo", "url", "image"] },
  Course: { required: ["name", "description"], recommended: ["provider"] },
  Review: { required: ["itemReviewed", "reviewRating", "author"], recommended: [] },
};

const has = (n: Node, field: string) =>
  field.split("|").some((f) => {
    const v = n[f];
    return v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0);
  });

const typesOf = (n: Node) => {
  const t = n["@type"];
  return (Array.isArray(t) ? t : [t]).filter(Boolean).map(String);
};

function isoDate(v: unknown) {
  return typeof v === "string" && !Number.isNaN(Date.parse(v));
}

/** Checagens específicas além dos campos */
function deep(type: string, n: Node, add: (s: LdIssue["severity"], m: string) => void) {
  if (["Article", "BlogPosting", "NewsArticle"].includes(type)) {
    if (typeof n.headline === "string" && n.headline.length > 110) add("warning", `headline has ${n.headline.length} chars (Google truncates long headlines).`);
    for (const f of ["datePublished", "dateModified"]) if (n[f] !== undefined && !isoDate(n[f])) add("error", `${f} is not an ISO 8601 date.`);
    const authors = (Array.isArray(n.author) ? n.author : [n.author]).filter(Boolean) as Node[];
    for (const a of authors) if (typeof a === "object" && !a.name) add("warning", "author without name.");
    if (typeof n.author === "string") add("warning", "author should be a Person/Organization object with name (and url), not a plain string.");
  }
  if (type === "BreadcrumbList") {
    const items = (Array.isArray(n.itemListElement) ? n.itemListElement : []) as Node[];
    items.forEach((it, i) => {
      if (it.position === undefined) add("error", `itemListElement[${i}] without position.`);
      if (!it.name && !(it.item as Node)?.name) add("error", `itemListElement[${i}] without name.`);
      if (!it.item && i < items.length - 1) add("error", `itemListElement[${i}] without item (URL); only the last crumb may omit it.`);
    });
  }
  if (type === "FAQPage") {
    const qs = (Array.isArray(n.mainEntity) ? n.mainEntity : [n.mainEntity]).filter(Boolean) as Node[];
    qs.forEach((q, i) => {
      if (!typesOf(q).includes("Question")) add("error", `mainEntity[${i}] is not a Question.`);
      if (!q.name) add("error", `mainEntity[${i}] (Question) without name.`);
      const ans = q.acceptedAnswer as Node | undefined;
      if (!ans?.text) add("error", `mainEntity[${i}] without acceptedAnswer.text.`);
    });
  }
  if (type === "Product" && n.offers) {
    const offers = (Array.isArray(n.offers) ? n.offers : [n.offers]) as Node[];
    for (const o of offers) if (!o.price && !o.lowPrice && !(o.priceSpecification as Node)?.price) add("error", "offers without price.");
  }
}

/** Percorre os blocos JSON-LD (inclusive @graph e objetos aninhados com @type) e valida cada tipo conhecido. */
export function validateStructuredData(blocks: unknown[]) {
  const issues: LdIssue[] = [];
  const found: string[] = [];
  const visit = (n: unknown, top: boolean) => {
    if (Array.isArray(n)) return n.forEach((x) => visit(x, top));
    if (!n || typeof n !== "object") return;
    const node = n as Node;
    if (node["@graph"]) visit(node["@graph"], true);
    for (const type of typesOf(node)) {
      found.push(type);
      const rule = RULES[type];
      // Tipos aninhados (author: Person, publisher: Organization) só são exigidos no topo
      if (!rule || !top) continue;
      const add = (severity: LdIssue["severity"], message: string) => issues.push({ severity, type, message });
      for (const f of rule.required) if (!has(node, f)) add("error", `missing required "${f.replace("|", '" or "')}".`);
      for (const f of rule.recommended) if (!has(node, f)) add("warning", `missing recommended "${f.replace("|", '" or "')}".`);
      deep(type, node, add);
    }
    for (const [k, v] of Object.entries(node)) if (k !== "@graph" && v && typeof v === "object") visit(v, false);
  };
  visit(blocks, true);
  return { types: [...new Set(found)], issues };
}
