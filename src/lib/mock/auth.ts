export interface MockUserPublic {
  id: string;
  fullName: string;
  universityId: string;
  email: string;
}

interface MockUserRecord extends MockUserPublic {
  expectedSecret: string;
}

const INITIAL_MOCK_USERS: readonly MockUserRecord[] = [
  {
    id: "mock-student-1",
    fullName: "Kavinda Perera",
    universityId: "EN121385",
    email: "student@unidesk.lk",
    expectedSecret: "UniDesk2026",
  },
];

let mockUsers: MockUserRecord[] = INITIAL_MOCK_USERS.map((user) => ({
  ...user,
}));

export function findMockUserByIdentifier(
  normalisedIdentifier: string,
): MockUserRecord | undefined {
  if (normalisedIdentifier.includes("@")) {
    return mockUsers.find((user) => user.email === normalisedIdentifier);
  }
  return mockUsers.find((user) => user.universityId === normalisedIdentifier);
}

export function findMockUserConflict(params: {
  universityId: string;
  email: string;
}): "universityId" | "email" | null {
  if (mockUsers.some((user) => user.universityId === params.universityId)) {
    return "universityId";
  }
  if (mockUsers.some((user) => user.email === params.email)) {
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
    fullName: params.fullName,
    universityId: params.universityId,
    email: params.email,
    expectedSecret: params.secret,
  };
  mockUsers.push(created);

  return {
    id: created.id,
    fullName: created.fullName,
    universityId: created.universityId,
    email: created.email,
  };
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
