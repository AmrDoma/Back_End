/**
 * Builds every LinkUp seed document in memory. Pure: no database access, deterministic ids,
 * and the same output for the same `now`, so it can be tested and re-applied safely.
 */
import { createHash } from "node:crypto";
import mongoose from "mongoose";
import { ORGS, COMPANIES } from "./data/orgs.ts";
import { PEOPLE, VISITOR, OWNER_SLUG, VISITOR_SLUG, COUNTRY_BY_CITY, type PersonSeed } from "./data/people.ts";
import { PAST_TITLES, FIELD_OF_STUDY, SCHOOLS_BY_CITY, OWNER_EXPERIENCE, OWNER_ORGS } from "./data/careers.ts";
import { LEGACY_POSTS, GENERIC_COMMENTS } from "./data/legacy.ts";
import { LEGACY_MEDIA, NEW_POSTS, REPOSTS, MORE_COMMENTS, type PostSeed } from "./data/posts.ts";
import { JOBS, CONVERSATIONS, PENDING_INVITES } from "./data/jobs.ts";

type Id = mongoose.Types.ObjectId;
type Doc = Record<string, any> & { _id: Id };
type Sub = Record<string, any>; // embedded documents (string ids or none)

export type SeedDocs = {
  organizations: Doc[];
  users: Doc[];
  posts: Doc[];
  comments: Doc[];
  reacts: Doc[];
  jobs: Doc[];
  jobapplications: Doc[];
  conversations: Doc[];
  notifications: Doc[];
};

export type BuildOptions = {
  /** Unix seconds that "now" means for relative dates. */
  now: number;
  /** Absolute URL of the folder that holds avatars/, covers/, logos/ and posts/. */
  mediaBase: string;
};

/** Deterministic ObjectId for a seed entity, stable across runs and machines. */
export function seedId(kind: string, key: string): Id {
  const hex = createHash("sha1").update(`linkup-seed:${kind}:${key}`).digest("hex").slice(0, 24);
  return new mongoose.Types.ObjectId(hex);
}

export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const seedEmail = (slug: string) => `${slug.replace("-", ".")}@linkup.demo`;

const REACTIONS = ["like", "like", "like", "like", "celebrate", "insightful", "insightful", "support", "love", "funny"];
const DAY = 86400;
const HOUR = 3600;

export function buildSeed({ now, mediaBase }: BuildOptions): SeedDocs {
  const rand = prng(2026);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
  const sample = <T>(arr: readonly T[], n: number): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, Math.max(0, Math.min(n, copy.length)));
  };
  const media = (path: string) => `${mediaBase.replace(/\/$/, "")}/${path}`;
  const date = (secondsAgo: number) => new Date((now - secondsAgo) * 1000);

  // ---- Organizations
  const orgId = (key: string) => seedId("org", key);
  const orgByKey = new Map(ORGS.map((o) => [o.key, o]));
  const organizations: Doc[] = [
    ...ORGS.map((o) => ({
      _id: orgId(o.key),
      name: o.name,
      category_type: o.category,
      website: "",
      logo: media(`logos/${o.key}.svg`),
      tagline: o.tagline,
      description: o.description,
      industry: o.industry,
      location: { country: o.country, city: o.city, address: "", state: "", postal_code: "", location_name: o.city },
      phone: "",
      size: o.size,
      type: o.type,
      posts: [] as Id[],
      followers: [] as Id[],
      blocked: [] as Id[],
      conversations: [] as Id[],
      admins: [] as Id[],
    })),
    ...OWNER_ORGS.map((o) => ({
      _id: orgId(o.key),
      name: o.name,
      category_type: "company",
      website: "",
      logo: media(`logos/${o.key}.svg`),
      tagline: "",
      description: "",
      posts: [] as Id[],
      followers: [] as Id[],
      blocked: [] as Id[],
      conversations: [] as Id[],
      admins: [] as Id[],
    })),
  ];
  const orgDoc = new Map(organizations.map((o) => [o._id.toString(), o]));

  // ---- People and their graph
  const everyone: PersonSeed[] = [...PEOPLE, VISITOR];
  const uid = (slug: string) => seedId("user", slug);
  const person = new Map(everyone.map((p) => [p.slug, p]));
  const slugs = PEOPLE.map((p) => p.slug); // the visitor is wired in separately
  const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const pending = new Set(PENDING_INVITES.map(([a, b]) => pairKey(a, b)));
  const links = new Map(everyone.map((p) => [p.slug, new Set<string>()]));
  const connect = (a: string, b: string) => {
    if (a === b || pending.has(pairKey(a, b))) return;
    links.get(a)!.add(b);
    links.get(b)!.add(a);
  };
  // Colleagues know each other.
  for (const a of PEOPLE) for (const b of PEOPLE) if (a.company && a.company === b.company) connect(a.slug, b.slug);
  // Amr knows most of the network, not all of it.
  for (const s of sample(slugs.filter((s) => s !== OWNER_SLUG), 58)) connect(OWNER_SLUG, s);
  // Everyone else knows a handful of people, more of them in the same city.
  for (const p of PEOPLE) {
    const sameCity = slugs.filter((s) => person.get(s)!.city === p.city);
    for (const s of sample(sameCity, 3)) connect(p.slug, s);
    for (const s of sample(slugs, 4)) connect(p.slug, s);
  }
  // The guest account starts with a believable network of its own.
  connect(VISITOR_SLUG, OWNER_SLUG);
  for (const s of sample(slugs.filter((s) => s !== OWNER_SLUG), 22)) connect(VISITOR_SLUG, s);

  const connectedAt = new Map<string, number>();
  for (const [a, set] of links) for (const b of set) {
    const k = pairKey(a, b);
    if (!connectedAt.has(k)) connectedAt.set(k, Math.floor(20 * DAY + rand() * 420 * DAY));
  }

  // Extra one-way follows: people follow a few accounts they aren't connected to.
  const follows = new Map(everyone.map((p) => [p.slug, new Set<string>(links.get(p.slug))]));
  for (const p of PEOPLE) for (const s of sample(slugs, 2)) if (s !== p.slug) follows.get(p.slug)!.add(s);

  // ---- Users (careers first, posts and activity get attached below)
  const yearsAgo = (y: number, monthOffset = 0) => new Date(Date.UTC(new Date(now * 1000).getUTCFullYear() - y, monthOffset, 1));
  const users = new Map<string, Doc>();
  everyone.forEach((p, i) => {
    const company = p.company ? orgByKey.get(p.company) : undefined;
    const isStudent = p.track === "student";
    const isOwner = p.slug === OWNER_SLUG;
    const isVisitor = p.slug === VISITOR_SLUG;

    const work: Sub[] = [];
    if (isOwner) {
      for (const e of OWNER_EXPERIENCE) {
        work.push({
          _id: seedId("exp", `${p.slug}:${e.org}`).toString(),
          title: e.title, employee_type: e.type, organization: orgId(e.org), is_current: e.current,
          start_date: new Date(Date.UTC(e.start[0], e.start[1], 1)), end_date: new Date(Date.UTC(e.end[0], e.end[1], 1)),
          location: e.location, description: e.description, location_type: "On-site", skills: p.skills.slice(0, 3), media: [],
        });
      }
    } else if (!isVisitor) {
      const tenure = 1 + Math.floor(rand() * 4);
      if (company && !isStudent) {
        work.push({
          _id: seedId("exp", `${p.slug}:current`).toString(),
          title: p.title, employee_type: /Intern/.test(p.title) ? "Internship" : "Full-time", organization: orgId(company.key),
          is_current: true, start_date: yearsAgo(tenure, Math.floor(rand() * 12)), end_date: null,
          location: `${company.city}, Egypt`, description: p.about, location_type: pick(["Hybrid", "On-site", "Hybrid", "Remote"]),
          skills: p.skills.slice(0, 3), media: [],
        });
      }
      const pastCount = isStudent ? (rand() < 0.5 ? 1 : 0) : 1 + Math.floor(rand() * 2);
      const titles = PAST_TITLES[p.track];
      let end = tenure;
      for (let j = 0; j < pastCount; j++) {
        const org = pick(COMPANIES.filter((c) => c.key !== p.company));
        const length = 1 + Math.floor(rand() * 2);
        work.push({
          _id: seedId("exp", `${p.slug}:past${j}`).toString(),
          title: isStudent ? titles[j % titles.length] : titles[Math.max(0, titles.length - 1 - j)],
          employee_type: isStudent || j === pastCount - 1 && rand() < 0.4 ? "Internship" : "Full-time",
          organization: orgId(org.key), is_current: false,
          start_date: yearsAgo(end + length, Math.floor(rand() * 12)), end_date: yearsAgo(end, Math.floor(rand() * 12)),
          location: `${org.city}, Egypt`, description: "", location_type: pick(["On-site", "Hybrid"]), skills: p.skills.slice(1, 3), media: [],
        });
        end += length;
      }
    }

    const schools = SCHOOLS_BY_CITY[p.city] ?? ["cu", "asu", "au"];
    const schoolKey = isOwner ? "cu" : /Ain Shams/.test(p.headline) ? "asu" : /Mansoura University/.test(p.headline) ? "mu"
      : /German University/.test(p.headline) ? "guc" : /Alexandria University/.test(p.headline) ? "au" : /Cairo University/.test(p.headline) ? "cu" : pick(schools);
    const field = isOwner ? "Systems and Biomedical Engineering" : isStudent ? p.title : pick(FIELD_OF_STUDY[p.track]);
    const gradYearsAgo = isStudent ? -1 - Math.floor(rand() * 2) : isOwner ? 0 : 2 + Math.floor(rand() * 9);
    const education: Sub[] = isVisitor ? [] : [{
      _id: seedId("edu", p.slug).toString(),
      school: orgId(schoolKey),
      degree: /Engineering/.test(field) ? "Bachelor of Engineering (BEng)" : /Arts|Law|Business|Psychology|Linguistics|Language/.test(field) ? "Bachelor's degree" : "Bachelor of Science (BSc)",
      field_of_study: field,
      start_date: isOwner ? new Date(Date.UTC(2021, 8, 1)) : yearsAgo(gradYearsAgo + 5, 8),
      end_date: isOwner ? new Date(Date.UTC(2026, 6, 1)) : yearsAgo(gradYearsAgo, 6),
      grade: pick(["Very Good", "Good", "Excellent", "Very Good with Honors", ""]),
      activites_and_socials: pick(["IEEE Student Branch", "ACM Student Chapter", "Google Developer Student Club", "Robotics team", "Debate club", ""]),
      skills: p.skills.slice(0, 2), description: "", media: [],
    }];

    const country = COUNTRY_BY_CITY[p.city] ?? "Egypt";
    const peers = [...links.get(p.slug)!];
    const companyName = company?.name;
    users.set(p.slug, {
      _id: uid(p.slug),
      user_id: p.slug,
      email: seedEmail(p.slug),
      temp_email: `${p.slug.replace("-", ".")}.temp@linkup.demo`,
      password: "", // set by apply.ts, never stored in the seed itself
      phone_number: 1000000000 + i,
      country_code: country === "Egypt" ? "+20" : "+971",
      profile_photo: media(`avatars/${p.slug}.svg`),
      cover_photo: media(`covers/cover-${(i % 12) + 1}.svg`),
      resume: "",
      bio: {
        first_name: p.first,
        last_name: p.last,
        headline: p.headline,
        experience: isOwner ? OWNER_ORGS.map((o) => o.name).slice(0, 1) : companyName ? [companyName] : [],
        education: isVisitor ? [] : [orgByKey.get(schoolKey)!.name],
        website: isOwner ? "https://amrdoma.dev" : "",
        contact_info: { phone_number: 1000000000 + i, country_code: "+20", phone_type: "Mobile", address: p.city, birthday: null, website: isOwner ? "https://amrdoma.dev" : "" },
        location: { country_region: country, city: p.city },
      },
      about: { about: p.about, skills: p.skills },
      skills: p.skills.map((name) => ({
        _id: seedId("skill", `${p.slug}:${name}`).toString(),
        name,
        endorsments: sample(peers, Math.floor(rand() * Math.min(6, peers.length))).map(uid),
        educations: [], experiences: work.length ? [work[0]._id] : [], licenses: [],
      })),
      work_experience: work,
      education,
      liscence_certificates: [],
      organizations: [],
      industry: company?.industry ?? (isStudent ? "Higher Education" : "Software Development"),
      connections: peers.map((s) => ({ _id: uid(s), date: date(connectedAt.get(pairKey(p.slug, s))!) })),
      received_connections: PENDING_INVITES.filter(([, to]) => to === p.slug).map(([from], j) => ({ _id: uid(from), date: date((j + 1) * 9 * HOUR) })),
      sent_connections: PENDING_INVITES.filter(([from]) => from === p.slug).map(([, to], j) => ({ _id: uid(to), date: date((j + 1) * 9 * HOUR) })),
      withdrawn_connections: [],
      followers: [...everyone.filter((q) => follows.get(q.slug)!.has(p.slug)).map((q) => uid(q.slug))],
      following: [...follows.get(p.slug)!].map(uid),
      privacy_settings: {
        flag_account_status: "Public", flag_who_can_send_you_invitations: "Everyone", flag_messaging_requests: true,
        messaging_read_receipts: true, make_follow_primary: false, Who_can_follow_you: "Everyone",
      },
      activity: { posts: [] as Id[], reacts: [] as Id[], comments: [] as Id[], media: [] },
      saved_posts: [] as Id[],
      status: /Recruit|Talent|Manager|Founder|CTO|Head of|Lead/.test(p.headline) ? "Hiring"
        : /Freelance|Consultant/.test(p.headline) ? "Providing services" : "Finding a new job",
      blocked: [], unblocked_users: [], conversations: [] as Id[], notification: [],
      applied_jobs: [] as Id[], saved_jobs: [] as Id[],
      sex: p.sex,
      subscription: { status: "canceled", plan: "free", cancel_at_period_end: false, subscribed: false },
      is_student: isStudent,
      is_verified: true,
      is_16_or_above: true,
      online_status: false,
      is_admin: isOwner,
      created_at: now - Math.floor((isVisitor ? 30 : 60 + i * 5) * DAY),
    });
    if (company) {
      const org = orgDoc.get(orgId(company.key).toString())!;
      org.followers.push(uid(p.slug));
      if (/Founder|CTO|Head of|Manager|Lead/.test(p.headline)) org.admins.push(uid(p.slug));
    }
  });
  // Followers of company pages beyond employees.
  for (const org of organizations) for (const s of sample(slugs, 8)) if (!org.followers.some((f: Id) => f.equals(uid(s)))) org.followers.push(uid(s));

  // ---- Posts
  const posts: Doc[] = [];
  const comments: Doc[] = [];
  const reacts: Doc[] = [];
  const postByKey = new Map<string, Doc>();
  const reacted = new Set<string>(); // user|target, the reacts collection has a unique index on it
  const user = (slug: string) => users.get(slug)!;

  const addReact = (slug: string, targetId: Id, targetType: "Post" | "Comment", when: number) => {
    const k = `${slug}|${targetId}`;
    if (reacted.has(k)) return null;
    reacted.add(k);
    const r = { _id: seedId("react", k), user_id: uid(slug), target_id: targetId, target_type: targetType, reaction: pick(REACTIONS), date: Math.min(when, now - 60) };
    reacts.push(r);
    user(slug).activity.reacts.push(r._id);
    return r._id;
  };

  const addComment = (postId: Id, key: string, slug: string, text: string, when: number, parent: Id | null) => {
    const c = {
      _id: seedId("comment", key), post_id: postId, parentId: parent, user_id: uid(slug), content: text, date: Math.min(when, now - 60),
      reacts: [] as Id[], tagged_users: [], is_edited: false,
    };
    comments.push(c);
    user(slug).activity.comments.push(c._id);
    return c;
  };

  const allPosts: (PostSeed & { id: string })[] = [
    ...LEGACY_POSTS.map(([author, text], i) => {
      const m = LEGACY_MEDIA.find(([match]) => text.includes(match));
      return { id: m ? m[2] : `legacy:${i}`, key: m?.[2], author, text, images: m?.[1] };
    }),
    ...NEW_POSTS.map((p, i) => ({ ...p, id: p.key ?? `new:${i}` })),
  ];
  // Spread posts over the last 45 days in a shuffled order; Amr's "LinkUp is open" post stays newest.
  const order = sample(allPosts.map((_, i) => i), allPosts.length);
  const ageOf = new Map<number, number>();
  order.forEach((postIndex, rank) => ageOf.set(postIndex, Math.floor(((rank + 1) / order.length) * 45 * DAY - rand() * 3 * HOUR) + 2 * HOUR));
  const pinned = allPosts.findIndex((p) => p.author === OWNER_SLUG && p.text.startsWith("LinkUp is open"));
  if (pinned >= 0) ageOf.set(pinned, 40 * 60);

  allPosts.forEach((p, i) => {
    const postId = seedId("post", p.id);
    const posted = now - ageOf.get(i)!;
    const author = user(p.author);
    const images = (p.images ?? []).map((name) => media(`posts/${name}`));
    const post: Doc = {
      _id: postId, user_id: uid(p.author).toString(), content: p.text, date: posted,
      media: { link: images, media_type: images.length > 1 ? "images" : images.length ? "image" : "none" },
      comments_disabled: "Anyone", public_post: true, reacts: [] as Id[], tagged_users: [], comments: [] as Id[],
      is_edited: false, is_company: false, post_type: "Standard", reposts: [] as Id[],
    };
    posts.push(post);
    if (p.key) postByKey.set(p.key, post);
    author.activity.posts.push(postId);
    if (images.length) author.activity.media.push(...images.map((m) => ({ media: m, title: "", description: "" })));

    // Reactions mostly come from the author's connections.
    const circle = [...links.get(p.author)!];
    const popular = p.author === OWNER_SLUG || !!p.thread || images.length > 0;
    const n = popular ? 14 + Math.floor(rand() * 26) : 3 + Math.floor(rand() * 16);
    for (let r = 0; r < n; r++) {
      const who = rand() < 0.85 && circle.length ? pick(circle) : pick(slugs);
      if (who === p.author) continue;
      const id = addReact(who, postId, "Post", posted + 120 + Math.floor(rand() * 30 * HOUR));
      if (id) post.reacts.push(id);
    }

    let t = posted + 600;
    if (p.thread) {
      p.thread.forEach(([who, text, replies], ci) => {
        t += 900 + Math.floor(rand() * 4 * HOUR);
        const root = addComment(postId, `${p.id}:t${ci}`, who, text, t, null);
        post.comments.push(root._id);
        for (const s of sample(circle, Math.floor(rand() * 5))) {
          const id = addReact(s, root._id, "Comment", t + 300);
          if (id) root.reacts.push(id);
        }
        (replies ?? []).forEach(([rw, rt], ri) => {
          t += 600 + Math.floor(rand() * 2 * HOUR);
          const reply = addComment(postId, `${p.id}:t${ci}:r${ri}`, rw, rt, t, root._id);
          post.comments.push(reply._id);
        });
      });
    } else {
      const pool = [...GENERIC_COMMENTS, ...MORE_COMMENTS];
      const texts = sample(pool, Math.floor(rand() * 4));
      texts.forEach((text, ci) => {
        const who = pick(circle.length ? circle : slugs);
        if (who === p.author) return;
        t += 900 + Math.floor(rand() * 6 * HOUR);
        post.comments.push(addComment(postId, `${p.id}:g${ci}`, who, text, t, null)._id);
      });
    }
  });

  // Reposts, dated after the original.
  REPOSTS.forEach((rp, i) => {
    const original = postByKey.get(rp.of);
    if (!original) throw new Error(`Repost ${i} points at unknown post key "${rp.of}"`);
    const id = seedId("post", `repost:${i}`);
    const posted = Math.min(now - 30 * 60, original.date + 2 * HOUR + Math.floor(rand() * 3 * DAY));
    const repost: Doc = {
      _id: id, user_id: uid(rp.author).toString(), content: rp.thought ?? "", date: posted,
      media: { link: [original._id.toString()], media_type: "post" },
      comments_disabled: "Anyone", public_post: true, reacts: [] as Id[], tagged_users: [], comments: [] as Id[],
      is_edited: false, is_company: false, post_type: rp.thought ? "Repost thought" : "Repost instant", reposts: [] as Id[],
    };
    if (rp.thought) {
      for (const who of sample([...links.get(rp.author)!], 2 + Math.floor(rand() * 8))) {
        const rid = addReact(who, id, "Post", posted + 600);
        if (rid) repost.reacts.push(rid);
      }
    }
    original.reposts.push(id);
    posts.push(repost);
    user(rp.author).activity.posts.push(id);
  });

  // A few saved posts for the two accounts people actually sign in to.
  for (const k of ["sherif-postmortem", "tamer-pentest", "mohab-gpu"]) user(OWNER_SLUG).saved_posts.push(postByKey.get(k)!._id);
  for (const k of ["amr-feed-arch", "engy-workshop"]) user(VISITOR_SLUG).saved_posts.push(postByKey.get(k)!._id);

  // ---- Jobs and applications
  const jobs: Doc[] = [];
  const jobapplications: Doc[] = [];
  JOBS.forEach((j) => {
    const org = orgByKey.get(j.company)!;
    const jobId = seedId("job", j.key);
    const apps: Id[] = [];
    for (const [slug, status] of j.applicants ?? []) {
      const p = person.get(slug)!;
      const appId = seedId("application", `${j.key}:${slug}`);
      apps.push(appId);
      jobapplications.push({
        _id: appId, job_id: jobId, user_id: uid(slug), first_name: p.first, last_name: p.last, email: seedEmail(slug),
        phone_number: user(slug).phone_number, country_code: "+20", resume: "", application_status: status,
        ...(status === "Accepted" || status === "Rejected" ? { resolved_at: now - Math.floor(rand() * 5 * DAY) } : {}),
      });
      user(slug).applied_jobs.push(jobId);
    }
    jobs.push({
      _id: jobId, organization_id: org ? orgId(org.key) : undefined, job_title: j.title, location: `${j.city}, Egypt`,
      job_type: j.type, workplace_type: j.workplace, organization_industry: [org.industry], experience_level: j.level,
      description: `${j.summary} ${org.name} is ${org.tagline.charAt(0).toLowerCase()}${org.tagline.slice(1)}.`,
      qualifications: [`Experience with ${j.skills.slice(0, 2).join(" and ")}`, "Clear written communication in English; Arabic is a plus"],
      responsibilities: ["Build and maintain production features", "Review code and share knowledge with the team", "Work closely with product and design"],
      benefits: ["Medical insurance", "Flexible hours", "Learning budget"],
      targetted_skills: j.skills, receive_applicants_by: "Email", receiving_method: `careers@${j.company}.example`,
      salary: j.salary, posted_time: date(Math.floor(rand() * 20 * DAY) + 3 * HOUR), applied_applications: apps, job_status: "Open",
    });
  });
  for (const k of ["pharos-ml", "tahrir-sre"]) user(OWNER_SLUG).saved_jobs.push(seedId("job", k));
  for (const k of ["lab-fullstack", "bahr-frontend", "mena-android"]) user(VISITOR_SLUG).saved_jobs.push(seedId("job", k));

  // ---- Conversations
  const conversations: Doc[] = [];
  CONVERSATIONS.forEach((c, ci) => {
    const id = seedId("conversation", `${c.a}|${c.b}`);
    const start = now - (ci + 1) * 7 * HOUR - Math.floor(rand() * DAY);
    const unread = c.unreadForA ?? 0;
    const a: Sub[] = [];
    const b: Sub[] = [];
    c.messages.forEach(([from, text], mi) => {
      const fromA = from === "a";
      const unseen = !fromA && mi >= c.messages.length - unread;
      (fromA ? a : b).push({
        sender_id: fromA ? c.a : c.b, messageId: seedId("message", `${c.a}|${c.b}|${mi}`).toString(), message: text,
        media: [], media_type: [], timestamp: new Date((start + mi * 11 * 60) * 1000), reacted: "false", is_seen: !unseen, is_edited: false,
      });
    });
    const [lastFrom, lastText] = c.messages[c.messages.length - 1];
    conversations.push({
      _id: id, user1_id: c.a, user2_id: c.b, user1_sent_messages: a, user2_sent_messages: b,
      last_message_time: new Date((start + (c.messages.length - 1) * 11 * 60) * 1000), last_message_text: lastText,
      unread_count_user1: unread, unread_count_user2: 0, is_blocked_by_user1: false, is_blocked_by_user2: false,
      user1_conversation_type: [unread ? "Unread" : "Read", ...(lastFrom === "b" && /role|job|hiring/i.test(lastText) ? ["Jobs"] : [])],
      user2_conversation_type: ["Read"],
    });
    user(c.a).conversations.push(id);
    user(c.b).conversations.push(id);
  });

  // ---- Notifications for the two accounts people sign in to.
  const notifications: Doc[] = [];
  for (const who of [OWNER_SLUG, VISITOR_SLUG]) {
    const mine = new Set(posts.filter((p) => p.user_id === uid(who).toString()).map((p) => p._id.toString()));
    const events: { sender: string; type: string; ref?: Id; content: string; at: number }[] = [];
    for (const r of reacts) if (r.target_type === "Post" && mine.has(r.target_id.toString())) {
      events.push({ sender: slugOf(r.user_id), type: "reacted", ref: r.target_id, content: "Someone reacted on a post", at: r.date });
    }
    for (const c of comments) if (mine.has(c.post_id.toString()) && !c.user_id.equals(uid(who))) {
      events.push({ sender: slugOf(c.user_id), type: "comment", ref: c.post_id, content: "commented on your post", at: c.date });
    }
    for (const [from, to] of PENDING_INVITES) if (to === who) events.push({ sender: from, type: "connection_request", content: "new connection request", at: now - 9 * HOUR });
    for (const c of CONVERSATIONS) if (c.a === who && c.unreadForA) events.push({ sender: c.b, type: "message", content: "sent you a message", at: now - 5 * HOUR });
    events.sort((x, y) => y.at - x.at).slice(0, 25).forEach((e, i) => {
      notifications.push({
        _id: seedId("notification", `${who}:${i}`), recipient_id: who, sender_id: e.sender, type: e.type,
        ...(e.ref ? { reference_id: e.ref } : {}), content: e.content, is_read: i >= 6, created_at: new Date(Math.min(e.at, now) * 1000),
      });
    });
  }

  function slugOf(id: Id): string {
    for (const [slug, u] of users) if (u._id.equals(id)) return slug;
    throw new Error(`No seed user for ${id}`);
  }

  for (const org of organizations) org.posts = [];
  return {
    organizations,
    users: [...users.values()],
    posts,
    comments,
    reacts,
    jobs,
    jobapplications,
    conversations,
    notifications,
  };
}
