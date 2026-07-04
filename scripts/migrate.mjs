// Applies SQL files in supabase/migrations against POSTGRES_URL_NON_POOLING.
// Run with: node scripts/migrate.mjs
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";

const PROJECT_DIR = fileURLToPath(new URL("..", import.meta.url));
const envPath = path.join(PROJECT_DIR, ".env.local");
for (const line of readFileSync(envPath, "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) {
    process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1");
  }
}

const rawConnectionString = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
if (!rawConnectionString) throw new Error("POSTGRES_URL_NON_POOLING not set in .env.local");
const connectionString = rawConnectionString.replace(/[?&]sslmode=[^&]+/, "");

const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });
await client.connect();

await client.query(
  "create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now())"
);
const { rows } = await client.query("select name from _migrations");
const applied = new Set(rows.map((r) => r.name));

const dir = path.join(PROJECT_DIR, "supabase", "migrations");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

let ran = 0;
for (const file of files) {
  if (applied.has(file)) {
    console.log(`Skipping ${file} (already applied)`);
    continue;
  }
  console.log(`Applying ${file}...`);
  const sql = readFileSync(path.join(dir, file), "utf8");
  await client.query(sql);
  await client.query("insert into _migrations (name) values ($1)", [file]);
  ran++;
}

console.log(`Applied ${ran} new migration file(s).`);
await client.end();
