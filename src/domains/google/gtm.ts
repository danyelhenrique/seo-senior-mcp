import { gapi } from "../../core/google.js";

const TM = "https://tagmanager.googleapis.com/tagmanager/v2";
/** Gatilho embutido "All Pages" (Initialization fica em 2147479573) */
export const ALL_PAGES_TRIGGER = "2147479553";

type Obj = Record<string, unknown> & { path?: string; name?: string };

/** Todas as contas e containers que a conta enxerga, com o ID público (GTM-XXXX). */
export async function listContainers() {
  const { account = [] } = await gapi<{ account?: Obj[] }>("GET", `${TM}/accounts`);
  const out: { account: string; accountPath: string; name: string; publicId: string; path: string; usageContext: unknown }[] = [];
  for (const a of account) {
    const { container = [] } = await gapi<{ container?: Obj[] }>("GET", `${TM}/${a.path}/containers`);
    for (const c of container)
      out.push({ account: String(a.name), accountPath: String(a.path), name: String(c.name), publicId: String(c.publicId), path: String(c.path), usageContext: c.usageContext });
  }
  return out;
}

/** Workspace padrão (ou o primeiro) do container. */
export async function defaultWorkspace(containerPath: string) {
  const { workspace = [] } = await gapi<{ workspace?: Obj[] }>("GET", `${TM}/${containerPath}/workspaces`);
  const ws = workspace.find((w) => w.name === "Default Workspace") ?? workspace[0];
  if (!ws) throw new Error(`No workspace in ${containerPath}.`);
  return ws as Obj & { path: string };
}

export async function workspaceOverview(containerPath: string, workspacePath?: string) {
  const ws = workspacePath ? { path: workspacePath } : await defaultWorkspace(containerPath);
  const [tags, triggers, variables, live] = await Promise.all([
    gapi<{ tag?: Obj[] }>("GET", `${TM}/${ws.path}/tags`),
    gapi<{ trigger?: Obj[] }>("GET", `${TM}/${ws.path}/triggers`),
    gapi<{ variable?: Obj[] }>("GET", `${TM}/${ws.path}/variables`),
    gapi<Obj>("GET", `${TM}/${containerPath}/versions:live`).catch(() => null),
  ]);
  const brief = (o: Obj) => ({ id: o.tagId ?? o.triggerId ?? o.variableId, name: o.name, type: o.type, path: o.path, parameter: o.parameter, firingTriggerId: o.firingTriggerId, filter: o.filter, customEventFilter: o.customEventFilter });
  return {
    workspacePath: ws.path,
    liveVersion: live ? { id: live.containerVersionId, name: live.name } : null,
    tags: (tags.tag ?? []).map(brief),
    triggers: (triggers.trigger ?? []).map(brief),
    variables: (variables.variable ?? []).map(brief),
  };
}

/** Código de instalação do GTM para o <head> e o começo do <body> (o agente aplica no projeto). */
export function installSnippet(publicId: string) {
  const id = publicId.replace(/[^A-Z0-9-]/gi, "");
  return {
    head: `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${id}');</script>
<!-- End Google Tag Manager -->`,
    bodyStart: `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${id}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`,
    notes: [
      "Put `head` as high as possible in <head> and `bodyStart` right after <body>.",
      "In Next.js App Router, prefer next/script with strategy=\"afterInteractive\" (or @next/third-parties GoogleTagManager) instead of raw HTML.",
      "Do not also load gtag.js directly for the same GA4 ID, or page views are counted twice.",
    ],
  };
}

/** Cria ou atualiza (pelo nome) uma tag ou um gatilho no workspace. Sem confirm, só mostra o plano. */
export async function upsert(kind: "tags" | "triggers" | "variables", workspacePath: string, body: Obj, confirm: boolean) {
  const key = kind === "tags" ? "tag" : kind === "triggers" ? "trigger" : "variable";
  const list = await gapi<Record<string, Obj[] | undefined>>("GET", `${TM}/${workspacePath}/${kind}`);
  const existing = (list[key] ?? []).find((o) => o.name === body.name);
  const plan = { action: existing ? "update" : "create", kind: key, workspacePath, name: body.name, body, current: existing ?? null };
  if (!confirm) return { dryRun: true, ...plan, next: "Review the plan, then call again with confirm: true. Changes stay in the workspace until gtm_publish." };
  const saved = existing
    ? await gapi<Obj>("PUT", `${TM}/${existing.path}`, { ...existing, ...body })
    : await gapi<Obj>("POST", `${TM}/${workspacePath}/${kind}`, body);
  return { dryRun: false, ...plan, saved: { path: saved.path, name: saved.name, id: saved.tagId ?? saved.triggerId ?? saved.variableId } };
}

/** Google tag (GA4) disparando em todas as páginas: o jeito atual de instalar o GA4 pelo GTM. */
export const googleTagBody = (measurementId: string, name = `Google tag ${measurementId}`): Obj => ({
  name,
  type: "googtag",
  parameter: [{ type: "template", key: "tagId", value: measurementId }],
  firingTriggerId: [ALL_PAGES_TRIGGER],
});

/** Evento GA4 disparado por um gatilho (ex.: clique em "Assinar"). */
export const ga4EventBody = (measurementId: string, eventName: string, triggerId: string, params: Record<string, string> = {}): Obj => ({
  name: `GA4 event - ${eventName}`,
  type: "gaawe",
  parameter: [
    { type: "template", key: "measurementIdOverride", value: measurementId },
    { type: "template", key: "eventName", value: eventName },
    ...(Object.keys(params).length
      ? [
          {
            type: "list",
            key: "eventSettingsTable",
            list: Object.entries(params).map(([k, v]) => ({
              type: "map",
              map: [
                { type: "template", key: "parameter", value: k },
                { type: "template", key: "parameterValue", value: v },
              ],
            })),
          },
        ]
      : []),
  ],
  firingTriggerId: [triggerId],
});

/** Cria uma versão com o que está no workspace e publica. Sem confirm, mostra o que vai ao ar. */
export async function publish(workspacePath: string, name: string, notes: string, confirm: boolean) {
  const status = await gapi<{ workspaceChange?: Obj[]; mergeConflict?: unknown[] }>("GET", `${TM}/${workspacePath}/status`);
  const changes = (status.workspaceChange ?? []).map((c) => ({
    changeStatus: c.changeStatus,
    item: (c.tag ?? c.trigger ?? c.variable ?? c.folder ?? c.client ?? c.template ?? {}) as Obj,
  }));
  const summary = changes.map((c) => `${c.changeStatus}: ${c.item.name ?? "(unnamed)"}`);
  if (status.mergeConflict?.length) return { dryRun: true, blocked: "Workspace has merge conflicts; resolve them in the GTM UI first.", changes: summary };
  if (!changes.length) return { dryRun: true, nothingToPublish: true };
  if (!confirm) return { dryRun: true, wouldPublish: summary, next: "Call again with confirm: true to create the version and publish it live." };
  const created = await gapi<{ containerVersion?: Obj; compilerError?: boolean }>("POST", `${TM}/${workspacePath}:create_version`, { name, notes });
  if (created.compilerError || !created.containerVersion?.path) return { dryRun: false, error: "GTM reported a compiler error; nothing was published.", created };
  const pub = await gapi<{ containerVersion?: Obj; compilerError?: boolean }>("POST", `${TM}/${created.containerVersion.path}:publish`);
  return { dryRun: false, published: !pub.compilerError, version: { id: pub.containerVersion?.containerVersionId, name }, changes: summary };
}

/* ---------------- Receitas de medição ---------------- */

/** Gatilhos embutidos de consentimento/inicialização */
export const CONSENT_INIT_TRIGGER = "2147479572";

const bool = (key: string, v: boolean) => ({ type: "boolean", key, value: String(v) });
const tpl = (key: string, value: string) => ({ type: "template", key, value });
const cond = (type: string, arg0: string, arg1: string, negate = false) => ({
  type,
  parameter: [tpl("arg0", arg0), tpl("arg1", arg1), ...(negate ? [bool("negate", true)] : [])],
});

export type Recipe = "scroll_depth" | "outbound_clicks" | "file_downloads" | "form_submit" | "click_text";

/** Gatilho + variáveis embutidas + evento GA4 de cada receita. */
function recipeParts(
  recipe: Recipe,
  opts: { text?: string; eventName?: string },
): { builtIns: string[]; trigger: Obj; event: string; params: Record<string, string> } {
  switch (recipe) {
    case "scroll_depth":
      return {
        builtIns: ["scrollDepthThreshold", "scrollDepthUnits", "scrollDirection"],
        trigger: {
          name: "Scroll depth 25/50/75/90",
          type: "scrollDepth",
          parameter: [
            bool("verticalThresholdOn", true),
            tpl("verticalThresholdUnits", "PERCENT"),
            tpl("verticalThresholdsPercent", "25,50,75,90"),
            bool("horizontalThresholdOn", false),
            tpl("triggerStartOption", "WINDOW_LOAD"),
          ],
        },
        event: opts.eventName ?? "scroll_depth",
        params: { percent_scrolled: "{{Scroll Depth Threshold}}" },
      };
    case "outbound_clicks":
      return {
        builtIns: ["clickUrl", "clickText", "clickUrlHostname", "pageHostname"],
        trigger: {
          name: "Outbound link click",
          type: "linkClick",
          waitForTags: { type: "boolean", value: "false" },
          checkValidation: { type: "boolean", value: "false" },
          filter: [cond("contains", "{{Click URL Hostname}}", "{{Page Hostname}}", true), cond("matchRegex", "{{Click URL}}", "^https?://")],
        },
        event: opts.eventName ?? "outbound_click",
        params: { link_url: "{{Click URL}}", link_text: "{{Click Text}}" },
      };
    case "file_downloads":
      return {
        builtIns: ["clickUrl", "clickText"],
        trigger: {
          name: "File download click",
          type: "linkClick",
          waitForTags: { type: "boolean", value: "false" },
          checkValidation: { type: "boolean", value: "false" },
          filter: [cond("matchRegex", "{{Click URL}}", "\\.(pdf|zip|rar|7z|docx?|xlsx?|pptx?|csv|txt|epub|mp3|mp4|dmg|exe)(\\?|$)")],
        },
        event: opts.eventName ?? "file_download_click",
        params: { file_url: "{{Click URL}}", link_text: "{{Click Text}}" },
      };
    case "form_submit":
      return {
        builtIns: ["formId", "formClasses", "formUrl"],
        trigger: { name: "Form submit", type: "formSubmission", waitForTags: { type: "boolean", value: "false" }, checkValidation: { type: "boolean", value: "true" } },
        event: opts.eventName ?? "form_submit",
        params: { form_id: "{{Form ID}}", form_destination: "{{Form URL}}" },
      };
    case "click_text": {
      if (!opts.text) throw new Error('click_text needs "text" (the visible text of the button/link, e.g. "Subscribe").');
      return {
        builtIns: ["clickText", "clickUrl", "pagePath"],
        trigger: { name: `Click: ${opts.text}`, type: "click", filter: [cond("equals", "{{Click Text}}", opts.text)] },
        event: opts.eventName ?? `click_${opts.text.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30)}`,
        params: { page_path: "{{Page Path}}" },
      };
    }
  }
}

/**
 * Receita pronta: ativa as variáveis embutidas, cria o gatilho e a tag de evento GA4.
 * Sem confirm, mostra o plano. Fica no workspace até gtm_publish.
 */
export async function applyRecipe(workspacePath: string, measurementId: string, recipe: Recipe, opts: { text?: string; eventName?: string }, confirm: boolean) {
  const r = recipeParts(recipe, opts);
  const trigger = Object.fromEntries(Object.entries(r.trigger).filter(([, v]) => v !== undefined)) as Obj;
  const note =
    recipe === "scroll_depth" || recipe === "outbound_clicks" || recipe === "file_downloads" || recipe === "form_submit"
      ? "GA4 Enhanced Measurement already tracks scroll (90%), outbound clicks, downloads and forms. Use this recipe for custom thresholds/params, and turn the matching Enhanced Measurement option off to avoid double counting."
      : undefined;
  if (!confirm)
    return {
      dryRun: true,
      recipe,
      builtInVariables: r.builtIns,
      trigger,
      tag: ga4EventBody(measurementId, r.event, "<trigger id after creation>", r.params),
      note,
      next: "Call again with confirm: true, then gtm_publish.",
    };
  const q = r.builtIns.map((t) => `type=${t}`).join("&");
  await gapi("POST", `${TM}/${workspacePath}/built_in_variables?${q}`).catch(() => null); // já ativas: ok
  const t = await upsert("triggers", workspacePath, trigger, true);
  const triggerId = String((t as { saved?: { id?: unknown } }).saved?.id ?? "");
  if (!triggerId) throw new Error("Trigger was not created.");
  const tag = await upsert("tags", workspacePath, ga4EventBody(measurementId, r.event, triggerId, r.params), true);
  return { dryRun: false, recipe, trigger: t, tag, note };
}

/* ---------------- Consent Mode v2 ---------------- */

/**
 * Consent Mode v2 básico: uma tag no "Consent Initialization" que define o padrão (negado nas
 * regiões informadas, ou em todas) antes de qualquer tag do Google. O banner do site chama
 * gtag('consent','update',…) quando o visitante aceita: o código vai em `siteCode`.
 */
export async function consentMode(workspacePath: string, opts: { regions?: string[]; defaultGranted?: boolean }, confirm: boolean) {
  const state = opts.defaultGranted ? "granted" : "denied";
  const region = opts.regions?.length ? `,region:${JSON.stringify(opts.regions)}` : "";
  const html = `<script>
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('consent','default',{ad_storage:'${state}',ad_user_data:'${state}',ad_personalization:'${state}',analytics_storage:'${state}',functionality_storage:'granted',security_storage:'granted',wait_for_update:500${region}});
gtag('set','ads_data_redaction',true);gtag('set','url_passthrough',true);
try{var c=localStorage.getItem('consent-v2');if(c)gtag('consent','update',JSON.parse(c));}catch(e){}
</script>`;
  const tag: Obj = {
    name: "Consent Mode v2 - default",
    type: "html",
    parameter: [tpl("html", html), bool("supportDocumentWrite", false)],
    firingTriggerId: [CONSENT_INIT_TRIGGER],
  };
  const siteCode = `// Call when the visitor answers the cookie banner (store the choice so the next visit starts with it)
function saveConsent(acceptAll) {
  var v = acceptAll ? 'granted' : 'denied';
  var c = { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v };
  try { localStorage.setItem('consent-v2', JSON.stringify(c)); } catch (e) {}
  window.dataLayer = window.dataLayer || [];
  // gtag must push the arguments object: a plain array is not read as a consent command
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'update', c);
}`;
  const result = await upsert("tags", workspacePath, tag, confirm);
  return {
    ...result,
    siteCode,
    notes: [
      "The site still needs a cookie banner that calls saveConsent(true/false). A certified CMP (Cookiebot, Usercentrics, CookieYes free tier…) can replace this tag and banner.",
      opts.regions?.length ? `Default is ${state} only in: ${opts.regions.join(", ")}; elsewhere tags run normally.` : `Default is ${state} everywhere.`,
      "In GTM, enable Admin → Container Settings → 'Enable consent overview' to review each tag's consent checks.",
    ],
  };
}

/* ---------------- Eventos do código → GTM ---------------- */

/** Variável de camada de dados (versão 2). O código gerado manda os parâmetros em event_params, limpo a cada evento. */
const dlvBody = (key: string): Obj => ({
  name: `DLV - ${key}`,
  type: "v",
  parameter: [tpl("name", `event_params.${key}`), { type: "integer", key: "dataLayerVersion", value: "2" }, bool("setDefaultValue", false)],
});

/** Gatilho de evento personalizado: dispara quando o dataLayer recebe { event: nome }. */
const customEventTrigger = (name: string, match: string, regex = false): Obj => ({
  name,
  type: "customEvent",
  customEventFilter: [cond(regex ? "matchRegex" : "equals", "{{_event}}", match)],
});

export interface SyncEvent {
  name: string;
  params: string[];
  ecommerce?: boolean;
}

/**
 * Cria no GTM o que o código de analytics (events_scaffold) manda para o dataLayer:
 * - eventos comuns: um gatilho por evento + variáveis DLV dos parâmetros + tag de evento GA4
 * - ecommerce: um gatilho para todos + uma tag GA4 com {{Event}} e "Send Ecommerce data" (fonte: Data Layer)
 * Sem confirm, só mostra o plano (não precisa de login).
 */
export async function syncEvents(workspacePath: string, measurementId: string, events: SyncEvent[], confirm: boolean) {
  const plain = events.filter((e) => !e.ecommerce);
  const ecommerce = events.filter((e) => e.ecommerce).map((e) => e.name);
  const paramKeys = [...new Set(plain.flatMap((e) => e.params))];
  const variables = paramKeys.map(dlvBody);
  const triggers = plain.map((e) => customEventTrigger(`CE - ${e.name}`, e.name));
  const ecoTrigger = ecommerce.length ? customEventTrigger("CE - ecommerce events", `^(${ecommerce.join("|")})$`, true) : null;
  const ecoTag = (triggerId: string): Obj => ({
    name: "GA4 event - ecommerce",
    type: "gaawe",
    parameter: [
      tpl("measurementIdOverride", measurementId),
      tpl("eventName", "{{Event}}"),
      bool("sendEcommerceData", true),
      tpl("getEcommerceDataFrom", "dataLayer"),
    ],
    firingTriggerId: [triggerId],
  });
  const tagFor = (e: SyncEvent, triggerId: string) =>
    ga4EventBody(measurementId, e.name, triggerId, Object.fromEntries(e.params.map((p) => [p, `{{DLV - ${p}}}`])));

  const notes = [
    "Ecommerce events use the GA4 Event tag with event name {{Event}} and More Settings → Ecommerce → Send Ecommerce data, data source Data Layer. The code clears the previous ecommerce object before each push.",
    "If GA4 is also loaded with gtag.js on the site, remove 'ga4' from the code's destinations (config) or events count twice.",
    "Custom parameters (not GA4 built-ins) only show in reports after registering them as custom dimensions (ga4_create_custom_dimension).",
  ];
  if (!confirm)
    return {
      dryRun: true,
      variables: variables.map((v) => v.name),
      triggers: [...triggers.map((t) => t.name), ...(ecoTrigger ? [ecoTrigger.name] : [])],
      tags: [...plain.map((e) => `GA4 event - ${e.name} (params: ${e.params.join(", ") || "none"})`), ...(ecommerce.length ? [`GA4 event - ecommerce (${ecommerce.join(", ")})`] : [])],
      notes,
      next: "Call again with confirm: true (needs Google access), then gtm_publish.",
    };

  const done: unknown[] = [];
  for (const v of variables) done.push(await upsert("variables", workspacePath, v, true));
  const idOf = (r: unknown) => String((r as { saved?: { id?: unknown } }).saved?.id ?? "");
  for (const [i, e] of plain.entries()) {
    const t = await upsert("triggers", workspacePath, triggers[i], true);
    done.push(t);
    done.push(await upsert("tags", workspacePath, tagFor(e, idOf(t)), true));
  }
  if (ecoTrigger) {
    const t = await upsert("triggers", workspacePath, ecoTrigger, true);
    done.push(t);
    done.push(await upsert("tags", workspacePath, ecoTag(idOf(t)), true));
  }
  return {
    dryRun: false,
    saved: done.map((d) => {
      const r = d as { action?: string; kind?: string; name?: unknown };
      return `${r.action} ${r.kind}: ${String(r.name)}`;
    }),
    notes,
    next: "Preview in GTM (Tag Assistant), then gtm_publish.",
  };
}
