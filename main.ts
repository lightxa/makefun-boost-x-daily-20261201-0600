// Entry program for the make.fun bounty "Boost make.fun's newest posts on X",
// round boost-x-daily-20261201-0600 (Node 22, standard library only).
//
// What the entry is: four quote posts on X from the @ineasybv account, each
// one answering a different recent post by @makefunai. Their addresses are
// listed in POSTS.json beside this file. Nothing this program prints or
// writes is scored; the house reads POSTS.json from the repository itself.
// The program exists so the list reaches the grader in a known-good shape:
// it checks the file once, then copies it unchanged into the output folder.
//
// Directory settings (the grader's container mounts the repository at /bot
// and expects results under /output; both can be overridden for local runs):
//   MAKEFUN_BOT_DIR     where POSTS.json is read from  (default /bot)
//   MAKEFUN_OUTPUT_DIR  where POSTS.json is written to (default /output)
//
// Try it locally:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const POSTS_FILE = 'POSTS.json';
const MIN_POSTS = 1;
const MAX_POSTS = 4;

const repoDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Reads POSTS.json at `path` and returns its raw bytes once the content has
// passed validation, so the copy step below moves exactly what was checked.
// Throws an Error with a plain-language reason when the file is malformed.
function loadCheckedBytes(path: string): Buffer {
  const raw = readFileSync(path);

  let doc: unknown;
  try {
    doc = JSON.parse(raw.toString('utf8'));
  } catch {
    throw new Error(`${POSTS_FILE} is not valid JSON`);
  }

  if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) {
    throw new Error(`${POSTS_FILE} must hold a JSON object like {"posts": [...]}`);
  }

  const list = (doc as { posts?: unknown }).posts;
  if (!Array.isArray(list)) {
    throw new Error(`${POSTS_FILE} needs a "posts" array of post addresses`);
  }
  if (list.length < MIN_POSTS || list.length > MAX_POSTS) {
    throw new Error(
      `${POSTS_FILE} must list ${MIN_POSTS} to ${MAX_POSTS} posts, but lists ${list.length}`,
    );
  }
  for (const item of list) {
    if (typeof item !== 'string' || item.length === 0) {
      throw new Error(`${POSTS_FILE} entries must all be non-empty address strings`);
    }
  }

  return raw;
}

// Copies the validated bytes of POSTS.json into the output directory,
// creating that directory first when it does not exist yet. Writing the
// buffer that validation already read keeps the output byte for byte equal
// to the repository file, with no re-encoding in between.
function deliverPosts(): void {
  const bytes = loadCheckedBytes(join(repoDir, POSTS_FILE));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, POSTS_FILE), bytes);
}

try {
  deliverPosts();
} catch (err) {
  const reason = err instanceof Error ? err.message : String(err);
  console.error(`boost-x-daily-20261201-0600 entry failed: ${reason}`);
  process.exit(1);
}
