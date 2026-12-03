/**
 * LinkUp seed and maintenance commands for the persistent database.
 *
 *   tsx src/seed/cli.ts seed                 seed an empty database (no-op once seeded)
 *   tsx src/seed/cli.ts restore              manual: put all seed content back (undoes edits to seed accounts)
 *   tsx src/seed/cli.ts reset-visitor        wipe the guest account's activity, reset only its seed state
 *   tsx src/seed/cli.ts set-password EMAIL   read a new password from stdin for one account
 *   tsx src/seed/cli.ts backup DIR [KEEP]    gzip'd EJSON dump of every collection, keep the newest KEEP (7)
 *   tsx src/seed/cli.ts restore-backup FILE  replace the database with a backup (asks for --yes)
 *   tsx src/seed/cli.ts stats                document counts
 *
 * Env: DATABASE_URL (required), SEED_MEDIA_BASE, LINKUP_GUEST_PASSWORD.
 */
import { createReadStream, createWriteStream, mkdirSync, readdirSync, rmSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { createGunzip, createGzip } from "node:zlib";
import { createInterface } from "node:readline";
import { once } from "node:events";
import { MongoClient, BSON } from "mongodb";
import { seedIfEmpty, restoreSeed, resetVisitor, setPassword, ensureIndexes } from "./apply.ts";
import { ORGS } from "./data/orgs.ts";
import { OWNER_ORGS } from "./data/careers.ts";
import { PEOPLE, VISITOR } from "./data/people.ts";
import { LEGACY_MEDIA, NEW_POSTS } from "./data/posts.ts";

function mediaManifest() {
  const orgColor = new Map(ORGS.map((o) => [o.key, o.color]));
  return {
    avatars: [...PEOPLE, VISITOR].map((p, i) => ({
      slug: p.slug, first: p.first, last: p.last, sex: p.sex, index: i,
      color: (p.company && orgColor.get(p.company)) || "334155",
    })),
    logos: [...ORGS.map((o) => ({ key: o.key, name: o.name, color: o.color })), ...OWNER_ORGS.map((o) => ({ key: o.key, name: o.name, color: "1f2937" }))],
    covers: 12,
    posts: [...new Set([...LEGACY_MEDIA.flatMap(([, images]) => images), ...NEW_POSTS.flatMap((p) => p.images ?? [])])].sort(),
  };
}

const DEFAULT_MEDIA_BASE = "https://linkup.amrdoma.dev/seed-media";
export const DEFAULT_GUEST_PASSWORD = "LinkUpGuest@2026";

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8").replace(/\r?\n$/, "");
}

async function backup(client: MongoClient, dir: string, keep: number) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const final = join(dir, `linkup-${stamp}.ndjson.gz`);
  const tmp = `${final}.partial`;
  const gz = createGzip();
  const out = gz.pipe(createWriteStream(tmp, { mode: 0o600 }));
  const db = client.db();
  let n = 0;
  for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
    if (name.startsWith("system.")) continue;
    for await (const doc of db.collection(name).find()) {
      if (!gz.write(BSON.EJSON.stringify({ c: name, d: doc }, { relaxed: false }) + "\n")) await once(gz, "drain");
      n++;
    }
  }
  gz.end();
  await once(out, "finish");
  renameSync(tmp, final);
  const old = readdirSync(dir).filter((f) => /^linkup-.*\.ndjson\.gz$/.test(f)).sort().reverse().slice(keep);
  for (const f of old) rmSync(join(dir, f));
  console.log(`Backed up ${n} documents to ${final}; removed ${old.length} old backup(s).`);
}

/**
 * Loads the backup into a staging database first, so a bad file or a crash never leaves the
 * live one half-empty. Only then are the collections swapped in, after a safety backup of the
 * current data into DIR/pre-restore.
 */
async function restoreBackup(client: MongoClient, file: string) {
  const db = client.db();
  const staging = client.db(`${db.databaseName}_restore`);
  await staging.dropDatabase();
  const names = new Set<string>();
  const pending = new Map<string, unknown[]>();
  const flush = async (c: string) => {
    const docs = pending.get(c);
    if (docs?.length) await staging.collection(c).insertMany(docs as any[], { ordered: true });
    pending.set(c, []);
  };
  let n = 0;
  const rl = createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line) continue;
    const { c, d } = BSON.EJSON.parse(line, { relaxed: false }) as { c: string; d: unknown };
    names.add(c);
    if (!pending.has(c)) pending.set(c, []);
    pending.get(c)!.push(d);
    n++;
    if (pending.get(c)!.length >= 1000) await flush(c);
  }
  for (const c of names) await flush(c);
  if (!names.has("users")) {
    await staging.dropDatabase();
    throw new Error("That file has no users collection; refusing to restore it.");
  }

  await backup(client, join(dirname(file), "pre-restore"), 3);
  const admin = client.db("admin");
  for (const c of names) {
    await admin.command({ renameCollection: `${staging.databaseName}.${c}`, to: `${db.databaseName}.${c}`, dropTarget: true });
  }
  for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
    if (!name.startsWith("system.") && !names.has(name)) await db.collection(name).drop();
  }
  await staging.dropDatabase();
  await ensureIndexes(db);
  console.log(`Restored ${n} documents from ${file}. The data it replaced is in ${join(dirname(file), "pre-restore")}.`);
}

function keepCount(raw: string | undefined): number {
  const keep = Number(raw ?? 7);
  if (!Number.isInteger(keep) || keep < 1 || keep > 365) throw new Error("KEEP must be a whole number from 1 to 365.");
  return keep;
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === "media-manifest") {
    // What the front end's scripts/generate-seed-media.mjs must draw. No database needed.
    console.log(JSON.stringify(mediaManifest(), null, 2));
    return;
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  const opts = {
    mediaBase: process.env.SEED_MEDIA_BASE || DEFAULT_MEDIA_BASE,
    visitorPassword: process.env.LINKUP_GUEST_PASSWORD || DEFAULT_GUEST_PASSWORD,
    log: (m: string) => console.log(`  ${m}`),
  };
  const client = await new MongoClient(url, { serverSelectionTimeoutMS: 15000 }).connect();
  const db = client.db();
  try {
    switch (cmd) {
      case "seed":
        console.log((await seedIfEmpty(db, opts)) ? "Seeded LinkUp." : "Already seeded; nothing to do.");
        break;
      case "restore":
        await restoreSeed(db, opts);
        console.log("Seed content restored.");
        break;
      case "reset-visitor":
        console.log("Guest account reset:", JSON.stringify(await resetVisitor(db, opts)));
        break;
      case "set-password": {
        const email = args[0];
        if (!email) throw new Error("Usage: set-password EMAIL  (password on stdin)");
        const ok = await setPassword(db, email, await readStdin());
        if (!ok) throw new Error(`No account with email ${email}.`);
        console.log(`Password updated for ${email}.`);
        break;
      }
      case "backup":
        if (!args[0]) throw new Error("Usage: backup DIR [KEEP]");
        await backup(client, args[0], keepCount(args[1]));
        break;
      case "restore-backup":
        if (!args[0] || args[1] !== "--yes") throw new Error("Usage: restore-backup FILE --yes  (replaces the whole database)");
        await restoreBackup(client, args[0]);
        break;
      case "stats":
        for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
          console.log(`${name}: ${await db.collection(name).estimatedDocumentCount()}`);
        }
        break;
      default:
        throw new Error(`Unknown command "${cmd ?? ""}". See the header of src/seed/cli.ts.`);
    }
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
