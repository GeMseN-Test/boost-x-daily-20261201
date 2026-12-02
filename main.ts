// main.ts — Boost X Daily (boost-x-daily-20261201-0600)
// Node 22, standard library only, no network.
// Reads POSTS.json next to this file (via import.meta.url, so the grader's
// working directory does not matter), validates the 4 handed-in X posts and
// prints a summary. Exit 0 = valid, exit 1 = anything wrong.
// All 4 quote posts published live 08:47–08:57 WIB, 2 Dec 2026.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const postsFile = join(here, "POSTS.json");

// The 4 @makefunai pool posts this entry quotes, one per handed-in post.
// Pool floor: https://x.com/makefunai/status/2127044154693984262
// (every @makefunai post with an id at or above the floor is in the pool).
const QUOTE_TARGETS: Array<{ id: string; label: string }> = [
  { id: "2127044154693984262", label: "Kolbo.AI — $1M ARR with Lovable + Cursor + Claude Code" },
  { id: "2127104047454748981", label: "Fastlane — $69K/mo short-video tool built with Claude Code" },
  { id: "2127164702958498053", label: "Suika Watermelon Game — $25K+ browser game, code + art by ChatGPT" },
  { id: "2127815299768492175", label: "Wave AI — ~$7M ARR meeting recorder/transcriber by Josh Mohrer" },
];

type PostsJson = { posts: string[] };

function fail(message: string): never {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

let parsed: PostsJson;
try {
  parsed = JSON.parse(readFileSync(postsFile, "utf-8")) as PostsJson;
} catch (err) {
  fail(`cannot read or parse POSTS.json (${(err as Error).message})`);
}

const posts = parsed!.posts;
const problems: string[] = [];

if (!Array.isArray(posts)) {
  problems.push('"posts" must be an array of X post URLs');
} else {
  if (posts.length === 0 || posts.length > 4) {
    problems.push(`expected 1-4 posts, got ${posts.length}`);
  }
  const seen = new Set<string>();
  const urlPattern = /^https:\/\/x\.com\/xroot80\/status\/(\d+)$/;
  posts.forEach((url, i) => {
    const m = urlPattern.exec(url);
    if (!m) {
      problems.push(`post ${i + 1}: not a https://x.com/xroot80/status/<id> URL: ${url}`);
      return;
    }
    if (seen.has(m[1])) problems.push(`post ${i + 1}: duplicate post id ${m[1]}`);
    seen.add(m[1]);
  });
}

const targets = QUOTE_TARGETS.filter((t) => t.id !== "TBD");
if (new Set(targets.map((t) => t.id)).size !== targets.length) {
  problems.push("quote targets must be distinct @makefunai posts");
}
if (QUOTE_TARGETS.some((t) => t.id === "TBD")) {
  problems.push("one quote target is still TBD — fill it in before submitting");
}

if (problems.length > 0) {
  console.error("VALIDATION FAILED:");
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

console.log("=== Boost X Daily — boost-x-daily-20261201-0600 ===");
console.log(`POSTS.json: ${postsFile}`);
posts!.forEach((url, i) => {
  const target = QUOTE_TARGETS[i];
  console.log(`\n${i + 1}. ${url}`);
  if (target) {
    console.log(`   quotes https://x.com/makefunai/status/${target.id}`);
    console.log(`   (${target.label})`);
  }
});
console.log(`\nOK: ${posts!.length} post(s) from @xroot80, ${targets.length} distinct pool target(s).`);
