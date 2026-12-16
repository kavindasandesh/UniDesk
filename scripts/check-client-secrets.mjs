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
  "ADMIN_SESSION_SECRET",
  "PUSHER_SECRET",
  "ud_admin_session",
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
  const staticDirs = [];
  for (const candidate of buildCandidates) {
    try {
      const info = await stat(candidate);
      if (info.isDirectory()) {
        staticDirs.push(candidate);
      }
    } catch {
      // Try the next workspace build location.
    }
  }

  if (staticDirs.length === 0) {
    console.error(`Error: no Next.js build found. Run "pnpm build" before checking client bundles.`);
    process.exit(1);
  }

  const files = (
    await Promise.all(staticDirs.map((dir) => collectFiles(dir)))
  ).flat();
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
