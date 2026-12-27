const SUPABASE_POOLER = /\.pooler\.supabase\.com$/;

// The pooler that hosts this project's Supabase database. Update it if the database moves.
const POOLER_HOST = "aws-0-eu-central-1.pooler.supabase.com";
const DIRECT_URL = /^postgres(?:ql)?:\/\/postgres:([\s\S]*?)@?db\.([a-z0-9]+)\.supabase\.co(?::\d+)?\/(\w+)/;

/**
 * Supabase's direct address is IPv6-only, which Netlify cannot reach, so it is rewritten to the pooler.
 * Everything before "db." is the password, so unescaped symbols and template brackets are handled too.
 */
function normalize(value: string) {
  const match = DIRECT_URL.exec(value.trim());
  if (!match) return value.trim();
  const [, rawPassword, project, database] = match;
  let password = rawPassword.trim().replace(/^\[([\s\S]*)\]$/, "$1").trim();
  try { password = decodeURIComponent(password); } catch { /* A literal % in the password. */ }
  return `postgresql://postgres.${project}:${encodeURIComponent(password)}@${POOLER_HOST}:6543/${database}`;
}

function withPooler(value: string | undefined, port: string, params: Record<string, string>) {
  if (!value) return undefined;
  const address = normalize(value);
  let url: URL;
  try { url = new URL(address); } catch { return address; }
  if (!SUPABASE_POOLER.test(url.hostname)) return address;
  url.port = port;
  url.searchParams.delete("pgbouncer");
  for (const [key, param] of Object.entries(params)) url.searchParams.set(key, param);
  return url.toString();
}

/** App queries use Supabase's transaction pooler, which suits many short-lived functions. */
export function runtimeDatabaseUrl(value = process.env.DATABASE_URL) { return withPooler(value, "6543", { pgbouncer: "true" }); }

/** Migrations need a session, so they use the session pooler on the same host. */
export function migrationDatabaseUrl(value = process.env.DATABASE_URL) { return withPooler(value, "5432", {}); }
