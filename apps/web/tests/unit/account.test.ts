import { describe, expect, it } from "vitest";
import { hashPassword } from "@unidesk/db/password";
import {
  changeStudentPasswordWithRepo,
  deleteStudentAccountWithRepo,
  type AccountRepo,
} from "@/lib/account/service";

describe("Account service (2c)", () => {
  it("rejects wrong password and non-matching DELETE confirmation, then deletes account", async () => {
    const pwHash = await hashPassword("StudentPass123");
    const state = {
      users: [{ id: "u-1", passwordHash: pwHash, tokenVersion: 0 }],
      deletedIds: [] as string[],
    };
    const repo: AccountRepo = {
      async findUserById(id) {
        return state.users.find((u) => u.id === id) ?? null;
      },
      async updatePassword(id, nextHash) {
        const u = state.users.find((x) => x.id === id);
        if (u) {
          u.passwordHash = nextHash;
          u.tokenVersion += 1;
        }
      },
      async deleteUserAndPersonalData(id) {
        state.deletedIds.push(id);
        state.users = state.users.filter((u) => u.id !== id);
      },
    };

    const badConfirm = await deleteStudentAccountWithRepo(
      "u-1",
      { password: "StudentPass123", confirmation: "delete" },
      repo,
    );
    expect(badConfirm.ok).toBe(false);
    expect(state.users).toHaveLength(1);

    const badPass = await deleteStudentAccountWithRepo(
      "u-1",
      { password: "WrongPassword1", confirmation: "DELETE" },
      repo,
    );
    expect(badPass.ok).toBe(false);
    expect(state.users).toHaveLength(1);

    const ok = await deleteStudentAccountWithRepo(
      "u-1",
      { password: "StudentPass123", confirmation: "DELETE" },
      repo,
    );
    expect(ok.ok).toBe(true);
    expect(state.deletedIds).toEqual(["u-1"]);
    expect(state.users).toHaveLength(0);
  });

  it("changes password and increments tokenVersion", async () => {
    const pwHash = await hashPassword("OldPass123");
    const state = {
      users: [{ id: "u-2", passwordHash: pwHash, tokenVersion: 0 }],
    };
    const repo: AccountRepo = {
      async findUserById(id) {
        return state.users.find((u) => u.id === id) ?? null;
      },
      async updatePassword(id, nextHash) {
        const u = state.users.find((x) => x.id === id);
        if (u) {
          u.passwordHash = nextHash;
          u.tokenVersion += 1;
        }
      },
      async deleteUserAndPersonalData() {},
    };

    const fail = await changeStudentPasswordWithRepo(
      "u-2",
      { currentPassword: "Wrong123", newPassword: "NewPassword123" },
      repo,
    );
    expect(fail.ok).toBe(false);

    const ok = await changeStudentPasswordWithRepo(
      "u-2",
      { currentPassword: "OldPass123", newPassword: "NewPassword123" },
      repo,
    );
    expect(ok.ok).toBe(true);
    expect(state.users[0]!.tokenVersion).toBe(1);
  });
});
