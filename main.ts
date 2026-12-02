/**
 * Bounty: boost-x-daily-20261201-0600
 *
 * Local validator for the published X quote posts and their quoted @makefunai
 * pool targets. Uses Node 22 built-in modules only (no external packages or
 * network requests). Note: all 4 quote posts are live as of 2 Dec 2026.
 */

import { readFileSync } from "node:fs";

interface TargetEntry {
  url: string;
  label: string;
}

const TARGETS: TargetEntry[] = [
  {
    url: "https://x.com/makefunai/status/2127044154693984262",
    label: "Kolbo.AI ($1M ARR, built with Lovable + Cursor + Claude Code)",
  },
  {
    url: "https://x.com/makefunai/status/2127104047454748981",
    label: "Fastlane ($69K/mo, short-video tool, built with Claude Code)",
  },
  {
    url: "https://x.com/makefunai/status/2127164702958498053",
    label: "Suika Watermelon Game ($25K+, code + fruit visuals by ChatGPT)",
  },
  {
    url: "https://x.com/makefunai/status/2127815299768492175",
    label: "Wave AI (~$7M ARR, meeting recorder/transcriber, by Josh Mohrer)",
  },
];

// Validation and summary runner
const POST_URL_RE = /^https:\/\/x\.com\/xroot80\/status\/(\d+)$/;
const TARGET_URL_RE = /^https:\/\/x\.com\/makefunai\/status\/(\d+)$/;

interface PostsPayload {
  posts?: unknown;
}

function loadPostsFile(fileUrl: URL): { data?: PostsPayload; error?: string } {
  try {
    const raw = readFileSync(fileUrl, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return { error: "POSTS.json must contain a top-level JSON object." };
    }
    return { data: parsed as PostsPayload };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { error: `Failed to read or parse POSTS.json: ${msg}` };
  }
}

function validateTargets(targets: TargetEntry[]): string[] {
  const errors: string[] = [];
  const seenIds = new Set<string>();

  if (targets.length !== 4) {
    errors.push(`Expected 4 @makefunai targets, found ${targets.length}.`);
  }

  for (let i = 0; i < targets.length; i++) {
    const entry = targets[i];
    const url = entry.url.trim();
    if (!url || /tbd/i.test(url)) {
      errors.push(`Target #${i + 1} URL is empty or TBD.`);
      continue;
    }
    const match = TARGET_URL_RE.exec(url);
    if (!match) {
      errors.push(`Target #${i + 1} has invalid @makefunai URL: ${url}`);
      continue;
    }
    const id = match[1];
    if (seenIds.has(id)) {
      errors.push(`Target #${i + 1} duplicates @makefunai status ID ${id}.`);
    } else {
      seenIds.add(id);
    }
  }

  return errors;
}

function validatePosts(payload: PostsPayload): { posts: string[]; errors: string[] } {
  const errors: string[] = [];
  const validPosts: string[] = [];
  const seenIds = new Set<string>();

  if (!Array.isArray(payload.posts)) {
    errors.push('POSTS.json "posts" field must be an array.');
    return { posts: validPosts, errors };
  }

  if (payload.posts.length < 1 || payload.posts.length > 4) {
    errors.push(`"posts" must contain between 1 and 4 URLs (found ${payload.posts.length}).`);
  }

  for (let i = 0; i < payload.posts.length; i++) {
    const item: unknown = payload.posts[i];
    if (typeof item !== "string") {
      errors.push(`posts[${i}] must be a string URL.`);
      continue;
    }
    const match = POST_URL_RE.exec(item);
    if (!match) {
      errors.push(`posts[${i}] must match https://x.com/xroot80/status/<digits> (got "${item}").`);
      continue;
    }
    const id = match[1];
    if (seenIds.has(id)) {
      errors.push(`posts[${i}] duplicates @xroot80 status ID ${id}.`);
      continue;
    }
    seenIds.add(id);
    validPosts.push(item);
  }

  return { posts: validPosts, errors };
}

function main(): void {
  const postsUrl = new URL("./POSTS.json", import.meta.url);
  const loaded = loadPostsFile(postsUrl);
  const errors: string[] = [];

  if (loaded.error) {
    errors.push(loaded.error);
  }

  const targetErrors = validateTargets(TARGETS);
  errors.push(...targetErrors);

  let posts: string[] = [];
  if (loaded.data) {
    const postResult = validatePosts(loaded.data);
    posts = postResult.posts;
    errors.push(...postResult.errors);
  }

  if (errors.length > 0) {
    for (const err of errors) {
      console.error(`ERROR: ${err}`);
    }
    process.exit(1);
  }

  for (let i = 0; i < posts.length; i++) {
    const target = TARGETS[i];
    console.log(`${i + 1}. ${posts[i]}`);
    console.log(`   -> quotes ${target.url} | ${target.label}`);
  }
  console.log(`OK: ${posts.length} posts, ${TARGETS.length} distinct targets`);
}

main();
