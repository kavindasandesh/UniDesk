import { Pool } from "pg";

const userId = "00000000-0000-4000-8000-000000000001";
const userId2 = "00000000-0000-4000-8000-000000000002";

export default async function globalSetup() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for end-to-end tests.");
  }

  const pool = new Pool({ connectionString });
  for (const [id, uniId, email, name] of [
    [userId, "E2E-STUDENT-1", "e2e-student@unidesk.test", "E2E Student"],
    [userId2, "E2E-STUDENT-2", "e2e-student-2@unidesk.test", "E2E Student Two"],
  ] as const) {
    await pool.query(
      `INSERT INTO users (
         id, university_id, email, full_name, password_hash, role, email_verified_at
       )
       VALUES ($1, $2, $3, $4, $5, 'student', now())
       ON CONFLICT (id) DO UPDATE SET
         university_id = EXCLUDED.university_id,
         email = EXCLUDED.email,
         full_name = EXCLUDED.full_name,
         role = 'student',
         profile_role = NULL,
         university = NULL,
         country = NULL,
         faculty = NULL,
         academic_year = NULL,
         profile_completed = false`,
      [id, uniId, email, name, "not-used-by-e2e"],
    );
  }
  await pool.end();

  return async () => {
    const cleanupPool = new Pool({ connectionString });
    await cleanupPool.query("DELETE FROM users WHERE id = ANY($1::uuid[])", [
      [userId, userId2],
    ]);
    await cleanupPool.end();
  };
}
