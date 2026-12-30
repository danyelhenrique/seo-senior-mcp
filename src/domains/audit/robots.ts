/**
 * Parser de robots.txt (RFC 9309): grupos por user-agent, regra mais específica vence e,
 * no empate, Allow vence Disallow. Suporta "*" e "$" nos caminhos.
 */
export interface RobotsGroup {
  agents: string[];
  rules: { allow: boolean; path: string }[];
}

export function parseRobots(body: string) {
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  let cur: RobotsGroup | null = null;
  let lastWasAgent = false;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) groups.push((cur = { agents: [], rules: [] }));
      cur.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (key === "sitemap") sitemaps.push(value);
    else if ((key === "allow" || key === "disallow") && cur) {
      if (key === "disallow" && !value) continue; // "Disallow:" vazio = libera tudo
      cur.rules.push({ allow: key === "allow", path: value });
    }
  }
  return { groups, sitemaps };
}

const toRegex = (p: string) =>
  new RegExp("^" + p.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$").replace(/\$$/, "$"));

/** Grupo que vale para o robô: o nome mais específico que bate; senão "*". */
export function groupFor(groups: RobotsGroup[], userAgent: string) {
  const ua = userAgent.toLowerCase();
  let best: RobotsGroup | null = null;
  let bestLen = -1;
  for (const g of groups)
    for (const a of g.agents)
      if (a !== "*" && ua.includes(a) && a.length > bestLen) {
        best = g;
        bestLen = a.length;
      }
  return best ?? groups.find((g) => g.agents.includes("*")) ?? null;
}

/** O robô pode buscar o caminho? */
export function isAllowed(body: string, userAgent: string, path = "/") {
  const g = groupFor(parseRobots(body).groups, userAgent);
  if (!g) return { allowed: true, rule: null as string | null, group: null as string[] | null };
  let match: { allow: boolean; path: string } | null = null;
  for (const r of g.rules)
    if (toRegex(r.path).test(path) && (!match || r.path.length > match.path.length || (r.path.length === match.path.length && r.allow)))
      match = r;
  return { allowed: match ? match.allow : true, rule: match ? `${match.allow ? "Allow" : "Disallow"}: ${match.path}` : null, group: g.agents };
}
