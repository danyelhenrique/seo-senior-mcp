import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { GoogleAuth, OAuth2Client, type Credentials } from "google-auth-library";
import { config, SCOPES, tokenFile } from "./config.js";

/** Something that can make authorized requests to Google APIs. */
export interface GoogleClient {
  request<T>(opts: { url: string; method?: string; data?: unknown; params?: Record<string, unknown> }): Promise<{ data: T }>;
}

export class AuthError extends Error {}

const SETUP_HINT = `Google access is not set up yet. Run "npx seo-senior-mcp auth login" in a terminal (it opens the browser), or see the README section "Google access".`;

function oauthClient(redirectUri?: string) {
  if (!config.clientId || !config.clientSecret)
    throw new AuthError(
      "Missing SEO_MCP_OAUTH_CLIENT_ID / SEO_MCP_OAUTH_CLIENT_SECRET. Create an OAuth client of type \"Desktop app\" in Google Cloud and set both variables (see README).",
    );
  return new OAuth2Client({ clientId: config.clientId, clientSecret: config.clientSecret, redirectUri });
}

function readToken(): Credentials | null {
  const f = tokenFile();
  if (!existsSync(f)) return null;
  try {
    return JSON.parse(readFileSync(f, "utf8")) as Credentials;
  } catch {
    return null;
  }
}

function saveToken(t: Credentials) {
  const f = tokenFile();
  // 600 desde a criação: o refresh token nunca fica legível para outros usuários, nem por um instante
  writeFileSync(f, JSON.stringify(t, null, 2), { mode: 0o600 });
  try {
    chmodSync(f, 0o600);
  } catch {
    // Windows: permissions are inherited from the user profile
  }
}

let cached: GoogleClient | null = null;

/** Authorized client: OAuth (stored refresh token) or a service account. */
export async function google(): Promise<GoogleClient> {
  if (cached) return cached;
  if (config.auth === "service-account") {
    if (!config.serviceAccountFile)
      throw new AuthError("SEO_MCP_AUTH=service-account needs GOOGLE_APPLICATION_CREDENTIALS (path to the JSON key).");
    const auth = new GoogleAuth({ keyFile: config.serviceAccountFile, scopes: SCOPES });
    cached = (await auth.getClient()) as unknown as GoogleClient;
    return cached;
  }
  const token = readToken();
  if (!token?.refresh_token) throw new AuthError(SETUP_HINT);
  const client = oauthClient();
  client.setCredentials(token);
  // Google may rotate the refresh token: keep the newest one
  client.on("tokens", (t) => saveToken({ ...readToken(), ...t }));
  cached = client as unknown as GoogleClient;
  return cached;
}

/**
 * Browser login (loopback redirect, PKCE): opens Google's consent page and stores the refresh
 * token in SEO_MCP_HOME. Runs from the CLI, never from inside the MCP server.
 */
export async function login(open: (url: string) => void) {
  const server = createServer();
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as AddressInfo).port;
  const redirect = `http://127.0.0.1:${port}/callback`;
  const client = oauthClient(redirect);
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
  const state = crypto.randomUUID();
  const url = client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256" as never,
  });

  const code = await new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new AuthError("Login timed out after 5 minutes.")), 5 * 60_000);
    server.on("request", (req, res) => {
      const u = new URL(req.url ?? "/", redirect);
      if (u.pathname !== "/callback") return void res.writeHead(404).end();
      const ok = u.searchParams.get("state") === state && u.searchParams.get("code");
      res.writeHead(ok ? 200 : 400, { "Content-Type": "text/html; charset=utf-8" });
      res.end(ok ? "<h1>Done. You can close this tab.</h1>" : "<h1>Login failed.</h1>");
      clearTimeout(timer);
      if (ok) resolve(u.searchParams.get("code")!);
      else reject(new AuthError(u.searchParams.get("error") || "Invalid login response."));
    });
    console.error(`Opening the browser to sign in to Google...\nIf it does not open, visit:\n${url}\n`);
    open(url);
  }).finally(() => server.close());

  const { tokens } = await client.getToken({ code, codeVerifier });
  if (!tokens.refresh_token) throw new AuthError("Google did not return a refresh token. Revoke the app at myaccount.google.com/permissions and try again.");
  saveToken(tokens);
  return tokens;
}

export function logout() {
  const f = tokenFile();
  if (existsSync(f)) rmSync(f);
  cached = null;
}

export function authStatus() {
  if (config.auth === "service-account")
    return { mode: "service-account", ready: !!config.serviceAccountFile, keyFile: config.serviceAccountFile || null };
  const t = readToken();
  return {
    mode: "oauth",
    clientConfigured: !!(config.clientId && config.clientSecret),
    signedIn: !!t?.refresh_token,
    scopes: t?.scope?.split(" ") ?? [],
    tokenFile: tokenFile(),
  };
}
