import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { resetMockUsers } from "@/lib/mock/auth";

afterEach(() => {
  cleanup();
  resetMockUsers();
});
