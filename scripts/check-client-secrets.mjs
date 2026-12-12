import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const cwd = process.cwd();
const buildCandidates = [
  path.resolve(cwd, "apps", "admin", ".next", "static"),
  path.resolve(cwd, "apps", "web", ".next", "static"),
  path.resolve(cwd, ".next", "static"),
];

const FORBIDDEN_SECRET_NAMES = [
  "AUTH_SECRET",
  "RESEND_API_KEY",
  "R2_SECRET_ACCESS_KEY",
  "CRON_SECRET",
  "ADMIN_ENCRYPTION_KEY",
];

async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
}

async function main() {
  let STATIC_DIR;
  for (const candidate of buildCandidates) {
    try {
      const info = await stat(candidate);
      if (info.isDirectory()) {
        STATIC_DIR = candidate;
        break;
      }
    } catch {
      // Try the next workspace build location.
    }
  }

  if (!STATIC_DIR) {
    console.error(`Error: no Next.js build found. Run "pnpm build" before checking client bundles.`);
    process.exit(1);
  }

  try {
    const info = await stat(STATIC_DIR);
    if (!info.isDirectory()) {
      console.error(`Error: ${STATIC_DIR} is not a directory. Run "pnpm build" first.`);
      process.exit(1);
    }
  } catch {
    console.error(`Error: ${STATIC_DIR} does not exist. Run "pnpm build" before checking client bundles.`);
    process.exit(1);
  }

  const files = await collectFiles(STATIC_DIR);
  const findings = [];

  for (const filePath of files) {
    const content = await readFile(filePath, "utf8");
    for (const secretName of FORBIDDEN_SECRET_NAMES) {
      if (content.includes(secretName)) {
        findings.push({
          file: path.relative(process.cwd(), filePath),
          secretName,
        });
      }
    }
  }

  if (findings.length > 0) {
    console.error("Forbidden server secret names detected in client static bundles:");
    for (const finding of findings) {
      console.error(`  - ${finding.secretName} found in ${finding.file}`);
    }
    process.exit(1);
  }

  console.log(`Scanned ${files.length} files in .next/static — no server secret references found.`);
}

main().catch((err) => {
  console.error("Failed to scan .next/static:", err);
  process.exit(1);
});
