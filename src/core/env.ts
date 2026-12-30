import fs from "node:fs";
import path from "node:path";

/**
 * Lê o .env da pasta atual, se existir, antes da configuração: assim as variáveis do MCP
 * (SEO_MCP_OAUTH_CLIENT_ID etc.) podem ficar no .env do projeto. Variáveis já definidas no
 * shell ou na config do cliente MCP têm prioridade (loadEnvFile não sobrescreve).
 */
const file = path.resolve(process.cwd(), ".env");
if (fs.existsSync(file)) {
  try {
    process.loadEnvFile(file);
  } catch {
    // .env ilegível: segue só com o ambiente
  }
}
