/**
 * Writes the LinkUp seed into a persistent MongoDB without trampling real users.
 *
 *  - seed:          first run only (guarded by a seed_meta marker); inserts everything.
 *  - restore:       puts every seed document back to its seed state. Array fields keep
 *                   entries that point at non-seed documents, so a real user's connection,
 *                   comment or reaction on seed content survives a restore.
 *  - resetVisitor:  removes everything the shared guest account created and resets only the
 *                   guest's own seed documents (nightly). Other seed documents are untouched.
 *
 * Documents are cast and validated through the app's own Mongoose models before writing,
 * so a field-name typo fails here instead of silently vanishing from the UI.
 */
import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import type { Db } from "mongodb";
import { buildSeed, seedId, type SeedDocs } from "./build.ts";
import { OWNER_SLUG, VISITOR_SLUG } from "./data/people.ts";

type Id = mongoose.Types.ObjectId;
type AnyDoc = Record<string, any>;
type Collection = keyof SeedDocs;

export type ApplyOptions = {
  mediaBase: string;
  visitorPassword: string;
  now?: number;
  log?: (msg: string) => void;
};

const MODEL_FILES: Record<Collection, string> = {
  organizations: "../models/organizations.model.ts",
  users: "../models/users.model.ts",
  posts: "../models/posts.model.ts",
  comments: "../models/comments.model.ts",
  reacts: "../models/reactions.model.ts",
  jobs: "../models/jobs.model.ts",
  jobapplications: "../models/job_applications.model.ts",
  conversations: "../models/conversations.model.ts",
  notifications: "../models/notifications.model.ts",
};

/** Array fields whose non-seed entries survive a restore, per collection. */
const MERGED_ARRAYS: Partial<Record<Collection, string[]>> = {
  users: [
    "connections", "received_connections", "sent_connections", "withdrawn_connections", "followers", "following",
    "blocked", "unblocked_users", "conversations", "saved_posts", "applied_jobs", "saved_jobs",
    "activity.posts", "activity.reacts", "activity.comments",
  ],
  posts: ["reacts", "comments", "reposts"],
  comments: ["reacts"],
  organizations: ["followers", "admins", "posts", "blocked", "conversations"],
  jobs: ["applied_applications"],
};

/** Collections where an existing document is left alone on restore (real messages live there). */
const INSERT_ONLY: Collection[] = ["conversations", "notifications"];

const get = (doc: AnyDoc, path: string) => path.split(".").reduce((v, k) => (v == null ? v : v[k]), doc);
const set = (doc: AnyDoc, path: string, value: unknown) => {
  const keys = path.split(".");
  let cur = doc;
  for (const k of keys.slice(0, -1)) cur = cur[k] ??= {};
  cur[keys[keys.length - 1]] = value;
};
const refOf = (entry: unknown): string => {
  const e = entry as AnyDoc;
  return String(e && typeof e === "object" && "_id" in e ? e._id : e);
};

/** Casts and validates every document through the app's models. Throws on the first invalid one. */
async function castAll(docs: SeedDocs): Promise<SeedDocs> {
  mongoose.set("autoIndex", false); // index specs are managed by ensureIndexes below
  const out = {} as SeedDocs;
  for (const name of Object.keys(MODEL_FILES) as Collection[]) {
    const Model = (await import(MODEL_FILES[name])).default as mongoose.Model<any>;
    out[name] = docs[name].map((raw) => {
      const doc = new Model(raw.password === "" ? { ...raw, password: "placeholder" } : raw);
      const err = doc.validateSync();
      if (err) throw new Error(`Seed ${name} ${raw._id}: ${err.message}`);
      const obj = doc.toObject({ depopulate: true, versionKey: false });
      if (raw.password === "") obj.password = "";
      return obj;
    });
  }
  return out;
}

/**
 * Index specs that differ from what the schemas used to declare: a unique index on an array
 * of follower ids, or a non-sparse unique temp_email, makes a second Google sign-up fail.
 */
export async function ensureIndexes(db: Db): Promise<void> {
  const users = db.collection("users");
  const existing = await users.indexes().catch(() => []);
  const want: { key: AnyDoc; name: string; unique?: boolean; sparse?: boolean }[] = [
    { key: { user_id: 1 }, name: "user_id_1", unique: true },
    { key: { email: 1 }, name: "email_1", unique: true },
    { key: { temp_email: 1 }, name: "temp_email_1", unique: true, sparse: true },
    { key: { followers: 1 }, name: "followers_1" },
    { key: { following: 1 }, name: "following_1" },
  ];
  for (const w of want) {
    const have = existing.find((i) => i.name === w.name);
    if (have && !!have.unique === !!w.unique && !!have.sparse === !!w.sparse) continue;
    if (have) await users.dropIndex(w.name);
    await users.createIndex(w.key, { name: w.name, ...(w.unique ? { unique: true } : {}), ...(w.sparse ? { sparse: true } : {}) });
  }
  await db.collection("reacts").createIndex({ user_id: 1, target_id: 1 }, { unique: true, name: "user_id_1_target_id_1" });
  await db.collection("notifications").createIndex({ recipient_id: 1, is_read: 1 });
  await db.collection("posts").createIndex({ user_id: 1, date: -1 });
  await db.collection("comments").createIndex({ post_id: 1, parentId: 1 });
}

/** Builds the seed. Later runs reuse the first seed's clock, so seed posts keep their dates. */
async function prepare(opts: ApplyOptions, db?: Db) {
  const meta = db ? await db.collection("seed_meta").findOne({ _id: "linkup" as any }) : null;
  const now = opts.now ?? (typeof meta?.seed_now === "number" ? meta.seed_now : Math.floor(Date.now() / 1000));
  const docs = await castAll(buildSeed({ now, mediaBase: opts.mediaBase }));
  const seedIds = new Set<string>();
  for (const list of Object.values(docs)) for (const d of list) seedIds.add(String(d._id));
  return { docs, seedIds };
}

async function writeAll(db: Db, docs: SeedDocs, seedIds: Set<string>, opts: ApplyOptions, mode: "insert" | "restore") {
  const lockedPassword = await bcrypt.hash(randomBytes(32).toString("hex"), 10); // nobody knows it
  const visitorPassword = await bcrypt.hash(opts.visitorPassword, 10);
  const visitorId = String(seedId("user", VISITOR_SLUG));

  for (const name of Object.keys(docs) as Collection[]) {
    const col = db.collection(name);
    const list = docs[name];
    const existing = new Map<string, AnyDoc>();
    if (mode === "restore") {
      for (const d of await col.find({ _id: { $in: list.map((d) => d._id) } }).toArray()) existing.set(String(d._id), d);
    }
    const ops = list.flatMap((seedDoc) => {
      const old = existing.get(String(seedDoc._id));
      if (old && INSERT_ONLY.includes(name) && !involvesVisitor(name, old)) return [];
      // Freshly built for this run, so it's safe to mutate. (structuredClone would strip ObjectId classes.)
      const doc: AnyDoc = seedDoc;
      if (name === "users") {
        const isVisitor = String(doc._id) === visitorId;
        doc.password = isVisitor ? visitorPassword : old?.password || lockedPassword;
      }
      if (old && String(doc._id) !== visitorId) {
        for (const path of MERGED_ARRAYS[name] ?? []) {
          const seedArr = (get(doc, path) ?? []) as unknown[];
          const have = new Set(seedArr.map(refOf));
          const kept = ((get(old, path) ?? []) as unknown as unknown[]).filter((e) => !seedIds.has(refOf(e)) && !have.has(refOf(e)));
          set(doc, path, [...seedArr, ...kept]);
        }
      }
      return [{ replaceOne: { filter: { _id: doc._id }, replacement: doc, upsert: true } }];
    });
    for (let i = 0; i < ops.length; i += 500) await col.bulkWrite(ops.slice(i, i + 500) as any, { ordered: false });
    opts.log?.(`${name}: ${ops.length} written`);
  }

  function involvesVisitor(name: Collection, doc: AnyDoc) {
    if (name === "conversations") return doc.user1_id === VISITOR_SLUG || doc.user2_id === VISITOR_SLUG;
    if (name === "notifications") return doc.recipient_id === VISITOR_SLUG;
    return false;
  }
}

/** First-run seed. Does nothing if the database was seeded before. */
export async function seedIfEmpty(db: Db, opts: ApplyOptions): Promise<boolean> {
  await ensureIndexes(db);
  if (await db.collection("seed_meta").findOne({ _id: "linkup" as any })) return false;
  const now = opts.now ?? Math.floor(Date.now() / 1000);
  const { docs, seedIds } = await prepare({ ...opts, now });
  await writeAll(db, docs, seedIds, opts, "restore"); // restore mode is safe on an empty db too
  await db.collection("seed_meta").updateOne(
    { _id: "linkup" as any },
    { $set: { seeded_at: new Date(), seed_now: now, users: docs.users.length, posts: docs.posts.length } },
    { upsert: true },
  );
  return true;
}

/**
 * Manual only: puts every seed document back to its seed state (undoing the owner's profile edits
 * and admin deletions of seed content), keeping real users' links to them.
 */
export async function restoreSeed(db: Db, opts: ApplyOptions): Promise<void> {
  await ensureIndexes(db);
  const { docs, seedIds } = await prepare(opts, db);
  await writeAll(db, docs, seedIds, opts, "restore");
  await db.collection("seed_meta").updateOne({ _id: "linkup" as any }, { $set: { restored_at: new Date() } }, { upsert: true });
}

/**
 * Deletes everything the shared guest account created since the seed and puts the guest's own
 * seed state back. Runs nightly; it never rewrites seed documents that aren't the guest's.
 */
export async function resetVisitor(db: Db, opts: ApplyOptions): Promise<Record<string, number>> {
  await ensureIndexes(db);
  const { docs, seedIds } = await prepare(opts, db);
  const visitor = seedId("user", VISITOR_SLUG);
  const notSeed = (ids: Id[]) => ids.filter((id) => !seedIds.has(String(id)));
  const counts: Record<string, number> = {};
  const ids = async (col: string, filter: AnyDoc) =>
    notSeed((await db.collection(col).find(filter, { projection: { _id: 1 } }).toArray()).map((d) => d._id as Id));

  const postIds = await ids("posts", { user_id: String(visitor) });
  let commentIds = await ids("comments", { $or: [{ user_id: visitor }, { post_id: { $in: postIds } }] });
  commentIds = [...commentIds, ...(await ids("comments", { parentId: { $in: commentIds } }))];
  const reactIds = await ids("reacts", { $or: [{ user_id: visitor }, { target_id: { $in: [...postIds, ...commentIds] } }] });
  const convIds = await ids("conversations", { $or: [{ user1_id: VISITOR_SLUG }, { user2_id: VISITOR_SLUG }] });
  const appIds = await ids("jobapplications", { user_id: visitor });

  counts.posts = (await db.collection("posts").deleteMany({ _id: { $in: postIds } })).deletedCount;
  counts.comments = (await db.collection("comments").deleteMany({ _id: { $in: commentIds } })).deletedCount;
  counts.reacts = (await db.collection("reacts").deleteMany({ _id: { $in: reactIds } })).deletedCount;
  counts.conversations = (await db.collection("conversations").deleteMany({ _id: { $in: convIds } })).deletedCount;
  counts.jobapplications = (await db.collection("jobapplications").deleteMany({ _id: { $in: appIds } })).deletedCount;
  counts.notifications = (await db.collection("notifications").deleteMany({
    _id: { $nin: [...seedIds].filter((s) => /^[0-9a-f]{24}$/.test(s)).map((s) => new mongoose.Types.ObjectId(s)) },
    $or: [{ recipient_id: VISITOR_SLUG }, { sender_id: VISITOR_SLUG }],
  })).deletedCount;

  // Unhook what was deleted from everyone else's documents.
  const gone = [...postIds, ...commentIds, ...reactIds];
  await db.collection("posts").updateMany({}, { $pull: { reacts: { $in: reactIds }, comments: { $in: commentIds }, reposts: { $in: postIds } } } as any);
  await db.collection("comments").updateMany({}, { $pull: { reacts: { $in: reactIds } } } as any);
  await db.collection("jobs").updateMany({}, { $pull: { applied_applications: { $in: appIds } } } as any);
  await db.collection("users").updateMany({}, {
    $pull: {
      "activity.posts": { $in: postIds }, "activity.comments": { $in: commentIds }, "activity.reacts": { $in: reactIds },
      saved_posts: { $in: gone }, conversations: { $in: convIds },
    },
  } as any);
  // Everyone loses every link to the guest; the seed's own guest links are put back below.
  await db.collection("users").updateMany({ _id: { $ne: visitor } }, {
    $pull: {
      connections: { _id: visitor }, received_connections: { _id: visitor }, sent_connections: { _id: visitor },
      withdrawn_connections: { _id: visitor }, blocked: { _id: visitor }, unblocked_users: { _id: visitor },
      followers: visitor, following: visitor,
    },
  } as any);
  await db.collection("organizations").updateMany({}, { $pull: { followers: visitor, admins: visitor, blocked: visitor } } as any);

  // Put the guest's own seed footprint back: its profile, its seed posts with their comments and
  // reactions, its applications, conversations and notifications. Nothing else in the seed is
  // rewritten, so the owner's edits and an admin's deletions of other seed content survive.
  const guestDocs = guestSubset(docs, String(visitor));
  await writeAll(db, guestDocs, seedIds, opts, "restore");

  // Re-link those documents (and the guest) from the seed documents that pointed at them.
  const refIds = new Set<string>([String(visitor)]);
  for (const list of Object.values(guestDocs)) for (const d of list) refIds.add(String(d._id));
  for (const name of Object.keys(MERGED_ARRAYS) as Collection[]) {
    const ops = docs[name].flatMap((doc) => {
      if (refIds.has(String(doc._id))) return [];
      const add: AnyDoc = {};
      for (const path of MERGED_ARRAYS[name] ?? []) {
        const entries = ((get(doc, path) ?? []) as unknown[]).filter((e) => refIds.has(refOf(e)));
        if (entries.length) add[path] = { $each: entries };
      }
      return Object.keys(add).length ? [{ updateOne: { filter: { _id: doc._id }, update: { $addToSet: add } } }] : [];
    });
    if (ops.length) await db.collection(name).bulkWrite(ops as any, { ordered: false });
  }
  return counts;
}

/** The seed documents that belong to the guest account, plus seed content hanging off its posts. */
function guestSubset(docs: SeedDocs, visitorId: string): SeedDocs {
  const mine = (d: AnyDoc) => String(d.user_id) === visitorId;
  const posts = docs.posts.filter(mine);
  const postIds = new Set(posts.map((p) => String(p._id)));
  const comments = docs.comments.filter((c) => mine(c) || postIds.has(String(c.post_id)));
  const commentIds = new Set(comments.map((c) => String(c._id)));
  for (const c of docs.comments) if (!commentIds.has(String(c._id)) && commentIds.has(String(c.parentId))) { comments.push(c); commentIds.add(String(c._id)); }
  const reacts = docs.reacts.filter((r) => mine(r) || postIds.has(String(r.target_id)) || commentIds.has(String(r.target_id)));
  return {
    organizations: [],
    jobs: [],
    users: docs.users.filter((u) => String(u._id) === visitorId),
    posts,
    comments,
    reacts,
    jobapplications: docs.jobapplications.filter(mine),
    conversations: docs.conversations.filter((c) => c.user1_id === VISITOR_SLUG || c.user2_id === VISITOR_SLUG),
    notifications: docs.notifications.filter((n) => n.recipient_id === VISITOR_SLUG || n.sender_id === VISITOR_SLUG),
  };
}

/** Sets the password for one seeded account (Amr's, in practice). */
export async function setPassword(db: Db, email: string, password: string): Promise<boolean> {
  if (password.length < 10) throw new Error("Use at least 10 characters.");
  const hash = await bcrypt.hash(password, 10);
  const res = await db.collection("users").updateOne({ email: email.toLowerCase() }, { $set: { password: hash } });
  return res.matchedCount === 1;
}

export { OWNER_SLUG, VISITOR_SLUG };
