import "dotenv/config";
import { readFileSync } from "node:fs";
import { count } from "drizzle-orm";
import { azkar } from "../drizzle/schema";
import { bulkCreateAzkar, getDb } from "./db";

/**
 * Loads the azkar from server/data/azkar.seed.json.
 *   pnpm db:seed            -> only when the table is empty
 *   pnpm db:seed --replace  -> deletes ALL existing azkar first, then loads the file
 *   pnpm db:seed --force    -> adds the file on top of what already exists (may duplicate)
 * Note: --replace gives every azkar a new id, so visitors' counters for today restart.
 */
async function main() {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_URL is not set or the database is unreachable");

  const [{ value }] = await db.select({ value: count() }).from(azkar);
  const replace = process.argv.includes("--replace");
  if (value > 0 && !replace && !process.argv.includes("--force")) {
    console.log(`azkar table already has ${value} rows. Use --replace to swap them for the file's content.`);
    process.exit(0);
  }

  const rows = JSON.parse(
    readFileSync(new URL("./data/azkar.seed.json", import.meta.url), "utf-8")
  );
  if (replace) {
    await db.delete(azkar);
    console.log(`Deleted ${value} existing azkar.`);
  }
  const inserted = await bulkCreateAzkar(rows);
  console.log(`Imported ${inserted} azkar.`);
  process.exit(0);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
