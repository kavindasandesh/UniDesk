import { normalizeUniversityId } from "@/lib/university-id";

export interface MockUserPublic {
  id: string;
  fullName: string;
  universityId: string;
  email: string;
}

interface MockUserRecord extends MockUserPublic {
  expectedSecret: string;
}

// Backend note (Step 3): the database will store the normalised university ID
// and use a unique index on it. Reuse normalizeUniversityId() in the DB layer.
export const INITIAL_TAKEN_UNIVERSITY_IDS = ["EN121385", "EN121"] as const;

const INITIAL_MOCK_USERS: readonly MockUserRecord[] = [
  {
    id: "mock-student-1",
    fullName: "Kavinda Perera",
    universityId: normalizeUniversityId("EN121385"),
    email: "student@unidesk.lk",
    expectedSecret: "UniDesk2026",
  },
  {
    id: "mock-student-2",
    fullName: "Amaya Fernando",
    universityId: normalizeUniversityId("EN121"),
    email: "amaya@unidesk.lk",
    expectedSecret: "UniDesk2026",
  },
];

let mockUsers: MockUserRecord[] = INITIAL_MOCK_USERS.map((user) => ({
  ...user,
}));

export function getTakenUniversityIds(): string[] {
  return mockUsers.map((user) => user.universityId);
}

export function findMockUserByIdentifier(
  rawOrNormalisedIdentifier: string,
): MockUserRecord | undefined {
  if (rawOrNormalisedIdentifier.includes("@")) {
    const email = rawOrNormalisedIdentifier.trim().toLowerCase();
    return mockUsers.find((user) => user.email === email);
  }
  const normalisedId = normalizeUniversityId(rawOrNormalisedIdentifier);
  return mockUsers.find((user) => user.universityId === normalisedId);
}

export function findMockUserConflict(params: {
  universityId: string;
  email: string;
}): "universityId" | "email" | null {
  const normalisedId = normalizeUniversityId(params.universityId);
  const normalisedEmail = params.email.trim().toLowerCase();

  if (mockUsers.some((user) => user.universityId === normalisedId)) {
    return "universityId";
  }
  if (mockUsers.some((user) => user.email === normalisedEmail)) {
    return "email";
  }
  return null;
}

export function insertMockUser(params: {
  fullName: string;
  universityId: string;
  email: string;
  secret: string;
}): MockUserPublic {
  const created: MockUserRecord = {
    id: `mock-student-${mockUsers.length + 1}`,
    fullName: params.fullName.trim(),
    universityId: normalizeUniversityId(params.universityId),
    email: params.email.trim().toLowerCase(),
    expectedSecret: params.secret,
  };
  mockUsers.push(created);

  return toPublicMockUser(created);
}

export function verifyMockUserSecret(
  user: MockUserRecord,
  candidate: string,
): boolean {
  return user.expectedSecret === candidate;
}

export function toPublicMockUser(user: MockUserRecord): MockUserPublic {
  return {
    id: user.id,
    fullName: user.fullName,
    universityId: user.universityId,
    email: user.email,
  };
}

export function resetMockUsers(): void {
  mockUsers = INITIAL_MOCK_USERS.map((user) => ({ ...user }));
}
