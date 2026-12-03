/**
 * Public-demo protections. Everything here is a no-op unless DEMO_MODE=true, so the
 * team's normal dev and production setups behave exactly as before.
 *
 * In demo mode:
 *  - routes that would let one visitor lock others out (password/email change, account
 *    delete, signup/OTP, admin creation, billing, uploads to Cloudinary) answer 403;
 *  - every client gets a per-IP rate limit, with a tighter one for writes and login;
 *  - user-authored text is length-capped, profanity-filtered, and may only link to
 *    an allowlist of hosts, so the shared feed can't be turned into a spam board.
 *
 * The public database is persistent; the shared guest account is wiped nightly
 * (src/seed/cli.ts reset-visitor) and Amr's admin account moderates the rest.
 */
import type { NextFunction, Request, Response } from "express";

export const DEMO_MODE = process.env.DEMO_MODE === "true";

const MAX_TEXT_LENGTH = 2000;

const ALLOWED_LINK_HOSTS = (process.env.DEMO_ALLOWED_LINK_HOSTS ??
  "github.com,linkedin.com,www.linkedin.com,youtube.com,www.youtube.com,youtu.be,wikipedia.org,en.wikipedia.org")
  .split(",")
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean)
  // Always allowed: the site's own host (seed avatars and company logos live there, and pickers
  // send whole objects with those URLs) and Google's photo host (Google members' profile photos).
  .concat([process.env.DOMAIN, "googleusercontent.com"].filter((h): h is string => Boolean(h)).map((h) => h.toLowerCase()));

// Whole-word matches only, so ordinary words that contain these letters still pass.
// Ambiguous words (names, places, everyday Arabic verbs) are deliberately left out. This is a
// cheap first line; the hourly reset is what actually bounds abuse.
const BLOCKED_WORDS = [
  "fuck", "fucking", "fucker", "shit", "bitch", "cunt", "pussy", "asshole", "bastard",
  "whore", "slut", "nigger", "nigga", "faggot", "retard", "porn", "xxx", "nude", "nudes",
  "onlyfans", "casino", "viagra", "crypto giveaway",
  "kosomak", "kosom", "sharmouta", "sharmota", "metnak", "khawal", "a7a",
  "كسمك", "شرموطة", "متناك", "احا",
];
const BLOCKED_RE = new RegExp(
  `(^|[^\\p{L}\\p{N}])(${BLOCKED_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?=$|[^\\p{L}\\p{N}])`,
  "iu"
);
// Scheme URLs, protocol-relative URLs, www., and bare domains with a common TLD.
const URL_RE = /(?:\b[a-z][a-z0-9+.-]*:\/\/|\/\/|\bwww\.)[^\s<>"']+|\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|co|me|xyz|info|biz|ru|cn|top|site|online|app|dev|link|ly|gg|tk|eg|live|shop|store)\b(?:\/[^\s<>"']*)?/gi;
const DANGEROUS_SCHEME_RE = /^\s*(?:javascript|data|vbscript|file):/i;

const ZERO_WIDTH_AND_MARKS = new RegExp("[\\p{M}\\u200B-\\u200F\\u2060\\uFEFF]", "gu");

/** Removes combining marks (Arabic diacritics, zalgo) and zero-width characters before matching. */
function normalize(text: string): string {
  return text.normalize("NFKD").replace(ZERO_WIDTH_AND_MARKS, "");
}

function hostAllowed(rawUrl: string): boolean {
  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl.replace(/^\/\//, "")}`;
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname.toLowerCase();
    return ALLOWED_LINK_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** Returns a reason string when user text should be rejected, otherwise null. */
export function checkText(text: string): string | null {
  if (text.length > MAX_TEXT_LENGTH) return `Text is limited to ${MAX_TEXT_LENGTH} characters in the demo.`;
  const plain = normalize(text);
  if (BLOCKED_RE.test(plain)) return "That wording isn't allowed in the public demo.";
  if (DANGEROUS_SCHEME_RE.test(plain)) return "Links in the public demo are limited to a few well-known sites.";
  for (const match of plain.match(URL_RE) ?? []) {
    if (!hostAllowed(match)) return "Links in the public demo are limited to a few well-known sites.";
  }
  return null;
}

/**
 * Fields that carry a URL or an uploaded file rather than prose. Uploads (data: URIs, base64)
 * are closed in the demo; plain URLs must point at an allowlisted host.
 */
const MEDIA_KEYS = new Set(["media", "link", "links", "profile_picture", "profile_photo", "cover_photo", "logo", "image", "file"]);
const UPLOADS_CLOSED = "Uploads are turned off in the public demo.";

function checkMediaValue(value: unknown, depth: number): string | null {
  if (depth > 6 || value === null || value === undefined) return null;
  if (typeof value === "string") {
    const v = value.trim();
    if (v === "" || (v.length <= 32 && /^[a-z_]+$/i.test(v))) return null; // empty or a media_type enum like "image"
    if (/^data:/i.test(v) || (v.length > 512 && /^[A-Za-z0-9+/=\s]+$/.test(v))) return UPLOADS_CLOSED;
    return hostAllowed(v) ? null : "Links in the public demo are limited to a few well-known sites.";
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const reason = checkMediaValue(item, depth + 1);
      if (reason) return reason;
    }
    return null;
  }
  if (typeof value === "object") {
    for (const item of Object.values(value as Record<string, unknown>)) {
      const reason = checkMediaValue(item, depth + 1);
      if (reason) return reason;
    }
  }
  return null;
}

// Ids, tokens and secrets: never prose, never shown to other visitors.
const SKIP_KEYS = new Set(["_id", "id", "user_id", "post_id", "token", "password"]);

/** Walks a JSON body and checks every string that a visitor typed. */
export function findBlockedContent(value: unknown, depth = 0): string | null {
  if (depth > 6 || value === null || value === undefined) return null;
  if (typeof value === "string") return checkText(value);
  if (Array.isArray(value)) {
    for (const item of value) {
      const reason = findBlockedContent(item, depth + 1);
      if (reason) return reason;
    }
    return null;
  }
  if (typeof value === "object") {
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (SKIP_KEYS.has(key)) continue;
      const reason = MEDIA_KEYS.has(key) ? checkMediaValue(item, depth + 1) : findBlockedContent(item, depth + 1);
      if (reason) return reason;
    }
  }
  return null;
}

// [method or "*", path regex] pairs that are closed in the demo.
// Google sign-in and admin moderation (DELETE/PATCH /api/v1/admin/..., which check is_admin
// themselves) are open: the database is persistent now and visitors get real accounts.
// Closing your own account is open too; the controller refuses it for seeded @linkup.demo accounts.
const BLOCKED_ROUTES: ReadonlyArray<readonly [string, RegExp]> = [
  ["*", /^\/webhook\/stripe/],
  ["*", /^\/api\/v1\/user\/(verify-email|signup\/|hash-password|send-otp|verify-otp|forget-password|reset-password|update-email|update-password|update-username|test-delete-account)/],
  ["*", /^\/api\/v1\/user\/subscription\/(checkout|cancel|resume)/],
  ["PUT", /^\/api\/v1\/user\/privacy-settings/],
  ["POST", /^\/api\/v1\/user\/profile\/(profile-picture|cover-photo|resume)/],
  ["PUT", /^\/api\/v1\/user\/profile\/(profile-picture|cover-photo|resume)/],
  ["DELETE", /^\/api\/v1\/user\/profile\/(profile-picture|cover-photo|resume)/],
  ["*", /^\/api\/v1\/admin\/create-admin/],
  ["*", /^\/api\/v1\/company\/(create-company-profile|delete-company-profile|make-admin|remove-admin)/],
];

export function isBlockedRoute(method: string, path: string): boolean {
  // Express routing is case-insensitive, so /API/v1/... reaches the same handler.
  const p = path.toLowerCase();
  const m = method.toUpperCase();
  return BLOCKED_ROUTES.some(([rm, re]) => (rm === "*" || rm === m) && re.test(p));
}

/**
 * The client IP. Behind cloudflared every request arrives from loopback, so only then is
 * CF-Connecting-IP trusted; a direct client can't spoof it.
 */
export function clientIp(req: Request): string {
  const remote = req.socket.remoteAddress ?? "";
  const fromLoopback = remote === "127.0.0.1" || remote === "::1" || remote === "::ffff:127.0.0.1";
  const cf = req.headers["cf-connecting-ip"];
  if (fromLoopback && typeof cf === "string" && cf.length > 0 && cf.length < 64) return cf;
  return remote;
}

type Bucket = { count: number; resetAt: number };

/** Fixed-window counter per key. Small on purpose: one process, memory resets with the demo. */
export class RateLimiter {
  private buckets = new Map<string, Bucket>();
  constructor(private readonly limit: number, private readonly windowMs: number) {}

  hit(key: string, now = Date.now()): boolean {
    const bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      if (this.buckets.size > 50_000) this.sweep(now);
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    bucket.count += 1;
    return bucket.count <= this.limit;
  }

  private sweep(now: number): void {
    for (const [key, bucket] of this.buckets) if (bucket.resetAt <= now) this.buckets.delete(key);
  }
}

const allRequests = new RateLimiter(300, 60_000);
const writeRequests = new RateLimiter(30, 60_000);
const loginRequests = new RateLimiter(10, 60_000);
export const socketMessages = new RateLimiter(20, 60_000);

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Route and rate gate. Mount before any router; it doesn't need the parsed body. */
export function demoGate(req: Request, res: Response, next: NextFunction): void {
  // Preflights carry no payload; counting them would charge each browser write twice.
  if (!DEMO_MODE || req.method === "OPTIONS") return next();
  const ip = clientIp(req);
  if (!allRequests.hit(ip)) {
    res.status(429).json({ message: "Too many requests. Please slow down." });
    return;
  }
  if (isBlockedRoute(req.method, req.path)) {
    res.status(403).json({ message: "This action is turned off in the public demo." });
    return;
  }
  const p = req.path.toLowerCase();
  if ((p.startsWith("/auth/login") || p === "/auth/google" || p === "/auth/google/callback") && !loginRequests.hit(ip)) {
    res.status(429).json({ message: "Too many sign-in attempts. Try again in a minute." });
    return;
  }
  if (WRITE_METHODS.has(req.method) && !writeRequests.hit(ip)) {
    res.status(429).json({ message: "You're posting too fast for the demo. Try again in a minute." });
    return;
  }
  next();
}

/** Content gate. Mount after express.json() so req.body is parsed. */
export function demoContentFilter(req: Request, res: Response, next: NextFunction): void {
  if (!DEMO_MODE || !WRITE_METHODS.has(req.method) || req.path.toLowerCase().startsWith("/auth/")) return next();
  // Multipart bodies are file uploads, which the demo doesn't accept; the filter below can't see into them.
  if (req.is("multipart/form-data")) {
    res.status(403).json({ message: UPLOADS_CLOSED });
    return;
  }
  const reason = findBlockedContent(req.body);
  if (reason) {
    res.status(422).json({ message: reason });
    return;
  }
  next();
}
