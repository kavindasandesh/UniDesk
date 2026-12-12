import readline from "node:readline/promises";
import { emitKeypressEvents, type Key } from "node:readline";
import { stdin as input, stdout as output } from "node:process";
import { hashPassword } from "@unidesk/db/password";
import { eq } from "drizzle-orm";
import { db } from "../packages/db/src/db";
import { users } from "../packages/db/src/db/schema";

function readHidden(prompt: string): Promise<string> {
  if (!input.isTTY) {
    throw new Error("Run this command in an interactive terminal to enter a password.");
  }

  emitKeypressEvents(input);
  const previousRawMode = input.isRaw;
  input.setRawMode(true);
  input.resume();
  output.write(prompt);

  return new Promise((resolve, reject) => {
    let value = "";
    const cleanup = () => {
      input.off("keypress", onKeypress);
      input.setRawMode(previousRawMode);
      output.write("\n");
    };
    const onKeypress = (character: string, key: Key) => {
      if (key.ctrl && key.name === "c") {
        cleanup();
        reject(new Error("Password entry cancelled."));
      } else if (key.name === "return" || key.name === "enter") {
        cleanup();
        resolve(value);
      } else if (key.name === "backspace") {
        value = value.slice(0, -1);
      } else if (!key.ctrl && !key.meta && character) {
        value += character;
      }
    };
    input.on("keypress", onKeypress);
  });
}

async function main(): Promise<void> {
  if (!input.isTTY) {
    throw new Error("Run this command in an interactive terminal to create a super admin.");
  }

  const rl = readline.createInterface({ input, output });

  try {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, "super_admin"))
      .limit(1);
    if (existing.length > 0) {
      throw new Error("A super_admin already exists.");
    }

    const email = (await rl.question("Super admin email: ")).trim().toLowerCase();
    rl.close();
    const password = await readHidden("Password: ");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Enter a valid email address.");
    }
    if (password.length < 12) {
      throw new Error("Password must be at least 12 characters.");
    }

    const passwordHash = await hashPassword(password);
    const universityId = `ADMIN-${email.split("@")[0].replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12)}`;
    await db.insert(users).values({
      universityId,
      email,
      fullName: "UniDesk Super Admin",
      passwordHash,
      role: "super_admin",
      emailVerifiedAt: new Date(),
    });
    console.log("Super admin created.");
  } finally {
    rl.close();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
