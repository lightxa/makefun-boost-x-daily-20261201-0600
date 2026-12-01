// Hand-in program for the make.fun bounty boost-x-daily-20261201-0600,
// "Boost make.fun's newest posts on X" (Node 22, standard library only).
//
// The entry itself lives on X: four quote posts from @ineasybv, each one
// answering a different fresh post by @makefunai (a $25,000 watermelon
// game, a $69K month, a $1M ARR, and the best game on the board). This
// repository only carries their addresses, in POSTS.json, and this program
// is the courier: it reads that list, sanity-checks every address, and
// drops an untouched copy into the output directory the grader expects.
// Scores come from the posts on X, never from anything printed here.
//
// Where things live can be overridden through the environment, which is
// how the program is exercised outside the grader's container:
//   MAKEFUN_BOT_DIR     folder holding POSTS.json (default: /bot)
//   MAKEFUN_OUTPUT_DIR  folder receiving the copy (default: /output)
//
// Local trial:
//   MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import fs from "node:fs";
import path from "node:path";

const LIST_NAME = "POSTS.json";
const SOURCE_FALLBACK = "/bot";
const TARGET_FALLBACK = "/output";
const FEWEST_POSTS = 1;
const MOST_POSTS = 4;

// An address counts only when it has the exact shape X's Share button
// produces: the x.com host, a handle, the word "status", and the numeric
// id of the post. Anything looser would let a malformed list through.
const ADDRESS_SHAPE = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/[0-9]+$/;

function checkAddress(value: unknown, position: number): string {
  if (typeof value !== "string") {
    throw new Error(`post number ${position} is not a text address`);
  }
  if (!ADDRESS_SHAPE.test(value)) {
    throw new Error(`post number ${position} is not an X post address: ${value}`);
  }
  return value;
}

// Loads POSTS.json from the source folder and returns both its parsed
// addresses and its exact original bytes. Handing back the bytes matters:
// the copy delivered later must be the file as committed, character for
// character, not a re-serialised rendering of it.
function loadList(sourceDir: string): { addresses: string[]; bytes: Buffer } {
  const filePath = path.join(sourceDir, LIST_NAME);
  let bytes: Buffer;
  try {
    bytes = fs.readFileSync(filePath);
  } catch {
    throw new Error(`${LIST_NAME} could not be read from ${sourceDir}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(bytes.toString("utf8"));
  } catch {
    throw new Error(`${LIST_NAME} does not parse as JSON`);
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`${LIST_NAME} must be a JSON object with a posts field`);
  }

  const rawList = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(rawList)) {
    throw new Error(`${LIST_NAME} is missing its posts array`);
  }
  if (rawList.length < FEWEST_POSTS || rawList.length > MOST_POSTS) {
    throw new Error(
      `${LIST_NAME} holds ${rawList.length} posts; the bounty takes ${FEWEST_POSTS} to ${MOST_POSTS}`,
    );
  }

  const addresses = rawList.map((entry, index) => checkAddress(entry, index + 1));
  if (new Set(addresses).size !== addresses.length) {
    throw new Error(`${LIST_NAME} names the same post twice`);
  }
  return { addresses, bytes };
}

// Resolves the two folders, validates the list, then delivers the copy.
function run(): void {
  const sourceDir = process.env.MAKEFUN_BOT_DIR ?? SOURCE_FALLBACK;
  const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? TARGET_FALLBACK;
  const { bytes } = loadList(sourceDir);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, LIST_NAME), bytes);
}

try {
  run();
} catch (problem) {
  const message = problem instanceof Error ? problem.message : String(problem);
  console.error(`boost-x-daily-20261201-0600 hand-in failed: ${message}`);
  process.exit(1);
}
