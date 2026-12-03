// Run with: npx tsx --test src/__tests__/demoGuard.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkText, findBlockedContent, isBlockedRoute, RateLimiter } from "../middleware/demoGuard.ts";

describe("demoGuard.checkText", () => {
  it("lets ordinary posts through", () => {
    assert.equal(checkText("Shipped the feed module today, cursor pagination works great"), null);
  });

  it("does not flag words that merely contain a blocked word", () => {
    assert.equal(checkText("Assessment for the class, Scunthorpe, Dickens and cocktail"), null);
  });

  it("blocks profanity in English and Arabic", () => {
    assert.notEqual(checkText("this is shit"), null);
    assert.notEqual(checkText("يا شرموطة"), null);
  });

  it("allows links to allowlisted hosts only", () => {
    assert.equal(checkText("my code: https://github.com/AmrDoma/tabsplit"), null);
    assert.notEqual(checkText("free money at https://evil.example.com/x"), null);
    assert.notEqual(checkText("visit www.spam-site.biz now"), null);
  });

  it("caps length", () => {
    assert.notEqual(checkText("a".repeat(2001)), null);
  });
});

describe("demoGuard.findBlockedContent", () => {
  it("walks nested bodies", () => {
    assert.equal(findBlockedContent({ content: "hello", media: { link: ["https://github.com/a.png"], media_type: "image" } }), null);
    assert.notEqual(findBlockedContent({ post: { content: ["fine", "fuck this"] } }), null);
  });
});

describe("demoGuard.isBlockedRoute", () => {
  it("closes account takeover and signup routes", () => {
    assert.equal(isBlockedRoute("PATCH", "/api/v1/user/update-password"), true);
    assert.equal(isBlockedRoute("PATCH", "/api/v1/user/update-email"), true);
    assert.equal(isBlockedRoute("DELETE", "/api/v1/user/test-delete-account"), true);
    assert.equal(isBlockedRoute("POST", "/api/v1/user/signup/starter"), true);
    assert.equal(isBlockedRoute("POST", "/api/v1/admin/create-admin"), true);
  });

  it("keeps normal demo actions open", () => {
    assert.equal(isBlockedRoute("POST", "/api/v2/post/create-post"), false);
    assert.equal(isBlockedRoute("POST", "/auth/login"), false);
    assert.equal(isBlockedRoute("GET", "/api/v1/user/privacy-settings"), false);
  });

  it("opens Google sign-in, closing your own account, and admin moderation", () => {
    assert.equal(isBlockedRoute("GET", "/auth/google"), false);
    assert.equal(isBlockedRoute("GET", "/auth/google/callback"), false);
    assert.equal(isBlockedRoute("POST", "/api/v1/user/google-signup/complete"), false);
    assert.equal(isBlockedRoute("DELETE", "/api/v1/user/delete-account"), false);
    assert.equal(isBlockedRoute("DELETE", "/api/v1/admin/users/someone"), false);
  });
});

describe("demoGuard review fixes", () => {
  it("blocks routes regardless of letter case", () => {
    assert.equal(isBlockedRoute("PATCH", "/API/v1/user/update-password"), true);
    assert.equal(isBlockedRoute("patch", "/api/V1/User/Update-Email"), true);
  });

  it("checks links and uploads hidden in media fields", () => {
    assert.notEqual(findBlockedContent({ content: "hi", media: { link: ["https://evil.com/x"] } }), null);
    assert.notEqual(findBlockedContent({ media: { link: ["data:image/png;base64,AAAA"] } }), null);
    assert.notEqual(findBlockedContent({ logo: "A".repeat(600) }), null);
    assert.equal(findBlockedContent({ media: { link: [], media_type: "none" } }), null);
  });

  it("allows Google profile photos but not look-alike hosts", () => {
    assert.equal(findBlockedContent({ profile_photo: "https://lh3.googleusercontent.com/a/abc=s96-c" }), null);
    assert.notEqual(findBlockedContent({ profile_photo: "https://googleusercontent.com.evil.io/a" }), null);
  });

  it("catches bare domains, protocol-relative and script URLs", () => {
    assert.notEqual(checkText("go to evil.com/x"), null);
    assert.notEqual(checkText("//evil.example/x"), null);
    assert.notEqual(checkText("javascript:alert(1)"), null);
    assert.equal(checkText("see github.com/AmrDoma"), null);
  });

  it("ignores diacritics when matching and leaves ordinary words alone", () => {
    assert.notEqual(checkText("شَرموطة"), null);
    assert.equal(checkText("Philip K. Dick wrote it on Kos island"), null);
  });
});

describe("RateLimiter", () => {
  it("allows up to the limit per window, then resets", () => {
    const limiter = new RateLimiter(2, 1000);
    assert.equal(limiter.hit("ip", 0), true);
    assert.equal(limiter.hit("ip", 10), true);
    assert.equal(limiter.hit("ip", 20), false);
    assert.equal(limiter.hit("ip", 1001), true);
  });
});
