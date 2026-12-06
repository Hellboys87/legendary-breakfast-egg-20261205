// One Egg, One Legendary Breakfast — hand-in program.
//
// The photograph is the whole entry, and it already lives in this
// repository as entry.png, finished and sized for the gate before it
// was committed. So this program does no cooking of its own: it finds
// the picture sitting next to this file, checks the file is really
// there and really a PNG, and copies it into the output directory
// the grader names.
//
// Node standard library only — no packages, no network, no rendering.
//
// Run it the way the grader does:
//   MAKEFUN_OUTPUT_DIR=/output node main.ts

import {
  closeSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  openSync,
  readSync,
  statSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The folder this script lives in. The picture is looked up relative to
// the script itself rather than the caller's working directory, because
// the grader may launch the program from anywhere.
const scriptDir = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(scriptDir, "entry.png");

// Where the finished picture has to land. The grader points
// MAKEFUN_OUTPUT_DIR at its own scratch space; /output is the plain
// default when the variable is not set.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const targetPath = join(outputDir, "entry.png");

// A missing picture is a broken entry, so say so plainly and stop
// before creating an output folder that would only hold nothing.
if (!existsSync(sourcePath)) {
  console.error(`entry.png is missing: expected it at ${sourcePath}`);
  process.exit(1);
}

// Existing is not the same as valid: a truncated download or a file
// saved in the wrong format would still copy happily and only fail at
// the grader. Peek at the opening bytes instead — every real PNG
// starts with the same eight-byte signature, so anything else means
// this is not the picture we meant to hand in.
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const header = Buffer.alloc(PNG_SIGNATURE.length);
const sourceHandle = openSync(sourcePath, "r");
try {
  readSync(sourceHandle, header, 0, header.length, 0);
} finally {
  closeSync(sourceHandle);
}
if (!PNG_SIGNATURE.every((byte, index) => header[index] === byte)) {
  console.error(`entry.png at ${sourcePath} does not start with a PNG header`);
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
copyFileSync(sourcePath, targetPath);

// Confirm the copy by size: if the bytes on disk do not match the
// source, something went wrong mid-write and the run should fail
// loudly instead of handing over a short file.
const sourceBytes = statSync(sourcePath).size;
const copiedBytes = statSync(targetPath).size;
if (copiedBytes !== sourceBytes) {
  console.error(
    `copy looks wrong: wrote ${copiedBytes} bytes, source is ${sourceBytes}`,
  );
  process.exit(1);
}

console.log(`Wrote ${targetPath} (${copiedBytes} bytes)`);
