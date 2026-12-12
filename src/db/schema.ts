import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["student", "admin"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  universityId: text("university_id").notNull().unique(), // stored normalised (trimmed, uppercase, no spaces/hyphens)
  email: text("email").notNull().unique(), // stored lowercase
  fullName: text("full_name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: userRole("role").notNull().default("student"),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  failedLogins: integer("failed_logins").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  tokenVersion: integer("token_version").notNull().default(0),
  profileRole: text("profile_role"),
  university: text("university"),
  country: text("country"),
  faculty: text("faculty"),
  academicYear: text("academic_year"),
  profileCompleted: boolean("profile_completed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const vacancies = pgTable(
  "vacancies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    company: text("company").notNull(),
    type: text("type").notNull(), // Internship | Industrial training | Graduate | Part-time | Entry-level
    field: text("field"),
    location: text("location"),
    deadline: date("deadline"), // null = rolling
    description: text("description").notNull(),
    eligibility: text("eligibility"),
    applyUrl: text("apply_url").notNull(),
    logoUrl: text("logo_url"),
    status: text("status").notNull().default("draft"), // draft | published | closed | hidden
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("vacancies_status_deadline_idx").on(t.status, t.deadline)],
);

export const vacancySaves = pgTable(
  "vacancy_saves",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    vacancyId: uuid("vacancy_id")
      .notNull()
      .references(() => vacancies.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.vacancyId] })],
);

export const applications = pgTable("applications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  vacancyId: uuid("vacancy_id").references(() => vacancies.id, {
    onDelete: "set null",
  }),
  externalTitle: text("external_title"), // used when the vacancy isn't on UniDesk
  externalCompany: text("external_company"),
  externalUrl: text("external_url"),
  status: text("status").notNull().default("saved"), // saved | applied | interview | offer | rejected
  note: text("note"), // private to the student
  deadline: date("deadline"),
  reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const applicationEvents = pgTable("application_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: uuid("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const authTokens = pgTable("auth_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  purpose: text("purpose").notNull(), // verify_email | reset_password
  tokenHash: text("token_hash").notNull(), // store a hash, never the raw token
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: uuid("actor_id").references(() => users.id),
  action: text("action").notNull(), // e.g. vacancy.publish, user.role_change
  targetId: text("target_id"),
  detail: text("detail"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const rateLimits = pgTable(
  "rate_limits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("rate_limits_key_created_idx").on(t.key, t.createdAt)],
);
