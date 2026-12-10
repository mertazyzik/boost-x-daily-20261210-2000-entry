// Entry program for the make.fun bounty "Boost make.fun's newest posts on X"
// (boost-x-daily-20261210-2000). Node 22, standard library only.
//
// The entry itself is the posts on X: up to 4 of our own posts, each quoting
// or directly replying to a different one of @makefunai's newest posts, all
// from one public account. This program's only job is to carry POSTS.json,
// the list of those posts' addresses, from the repository into the output
// directory, byte for byte, and exit 0. Nothing it writes is scored: the
// house reads POSTS.json from the submitted repository and the posts from X.
//
// The output directory is created when missing. Files inside it are
// overwritten, but the directory itself is NEVER removed: on the grader it
// is a mounted volume, and deleting it fails the run. No network, no clock,
// no files outside the repository, no environment secrets.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const SOURCE = join(BOT_DIR, "POSTS.json");
const DEST = join(OUTPUT_DIR, "POSTS.json");

function die(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

let text: string;
try {
  text = readFileSync(SOURCE, "utf8");
} catch (err) {
  die(`cannot read ${SOURCE}: ${(err as Error).message}`);
}

let data: unknown;
try {
  data = JSON.parse(text);
} catch (err) {
  die(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (
  typeof data !== "object" ||
  data === null ||
  !Array.isArray((data as { posts?: unknown }).posts)
) {
  die('POSTS.json must be an object of the form {"posts": [...]}');
}

const posts = (data as { posts: unknown[] }).posts;
if (posts.length < 1 || posts.length > 4) {
  die(`POSTS.json must name 1 to 4 posts, found ${posts.length}`);
}

const seenIds = new Set<string>();
const postAddress =
  /^https:\/\/(x\.com|twitter\.com|www\.x\.com|www\.twitter\.com|mobile\.twitter\.com)\/[^/]+\/status\/\d+$/;
for (const item of posts) {
  if (typeof item !== "string" || !postAddress.test(item)) {
    die(`not a post address: ${JSON.stringify(item)}`);
  }
  const id = item.split("/status/")[1];
  if (seenIds.has(id)) {
    die(`post ${id} is named twice`);
  }
  seenIds.add(id);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(DEST, text);
