import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  check,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", [
  "student",
  "lecturer",
  "mentor",
  "admin",
  "super_admin",
]);

export const adminRole = pgEnum("admin_role", ["admin", "super_admin"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  universityId: text("university_id").unique(), // stored normalised (trimmed, uppercase, no spaces/hyphens); null for lecturers/mentors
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
  degree: text("degree"),
  department: text("department"),
  bio: text("bio"),
  currency: text("currency").notNull().default("LKR"),
  interestsJson: text("interests_json").notNull().default("[]"),
  mentorAvailable: boolean("mentor_available").notNull().default(false),
  mentorExpertise: text("mentor_expertise"),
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
  (t) => [
    index("vacancies_status_deadline_idx").on(t.status, t.deadline),
    check(
      "vacancies_status_check",
      sql`status in ('draft', 'published', 'closed', 'hidden')`,
    ),
  ],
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
  targetType: text("target_type"),
  targetId: text("target_id"),
  reason: text("reason"),
  before: jsonb("before"),
  after: jsonb("after"),
  ipHash: text("ip_hash"),
  detail: text("detail"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const adminCredentials = pgTable("admin_credentials", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  totpSecretEncrypted: text("totp_secret_encrypted").notNull(),
  totpEnabledAt: timestamp("totp_enabled_at", { withTimezone: true }),
  recoveryCodesHashed: text("recovery_codes_hashed").array(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const adminInvites = pgTable("admin_invites", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  role: adminRole("role").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (t)=>[index("admin_invites_email_created_idx").on(t.email,t.createdAt)]);

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [index("admin_sessions_user_id_idx").on(t.userId)],
);

export const adminLoginAttempts = pgTable(
  "admin_login_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifierHash: text("identifier_hash").notNull(),
    ipHash: text("ip_hash").notNull(),
    success: boolean("success").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("admin_login_attempts_identifier_created_idx").on(
      t.identifierHash,
      t.createdAt,
    ),
  ],
);

export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  reporterId: uuid("reporter_id")
    .notNull()
    .references(() => users.id),
  targetType: text("target_type").notNull(),
  targetId: uuid("target_id").notNull(),
  reason: text("reason").notNull(),
  details: text("details"),
  status: text("status").notNull().default("open"),
  resolvedBy: uuid("resolved_by").references(() => users.id),
  resolutionNote: text("resolution_note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
}, (t)=>[
  index("reports_status_created_idx").on(t.status,t.createdAt),
  check(
    "reports_status_check",
    sql`status in ('open', 'dismissed', 'actioned')`,
  ),
]);

export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedBy: uuid("updated_by").references(() => users.id),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const adminTotpReplays = pgTable(
  "admin_totp_replays",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    timestep: text("timestep").notNull(),
    usedAt: timestamp("used_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.timestep] })],
);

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

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    university: text("university").notNull().default(""),
    status: text("status").notNull().default("planning"),
    joinCode: text("join_code").notNull(),
    joinCodeExpiresAt: timestamp("join_code_expires_at", { withTimezone: true })
      .default(sql`now() + interval '30 days'`)
      .notNull(),
    budgetLkr: integer("budget_lkr").notNull().default(0),
    currency: text("currency").notNull().default("LKR"),
    course: text("course").notNull().default(""),
    color: text("color").notNull().default("#B8F01E"),
    startDate: timestamp("start_date", { withTimezone: true }),
    dueDate: timestamp("due_date", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("projects_join_code_idx").on(t.joinCode),
    index("projects_owner_idx").on(t.ownerId),
    check(
      "projects_status_check",
      sql`status in ('planning', 'in_progress', 'at_risk', 'completed')`,
    ),
  ],
);

export const projectMembers = pgTable(
  "project_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"),
    canEdit: boolean("can_edit").default(true).notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("project_members_project_user_idx").on(t.projectId, t.userId),
    check(
      "project_members_role_check",
      sql`role in ('owner', 'member', 'mentor', 'lecturer')`,
    ),
  ],
);

export const projectTasks = pgTable(
  "project_tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    status: text("status").notNull().default("todo"),
    priority: text("priority").notNull().default("med"),
    assigneeName: text("assignee_name").notNull().default(""),
    dueDate: timestamp("due_date", { withTimezone: true }),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("project_tasks_project_idx").on(t.projectId),
    check(
      "project_tasks_status_check",
      sql`status in ('todo', 'in_progress', 'review', 'done')`,
    ),
    check(
      "project_tasks_priority_check",
      sql`priority in ('high', 'med', 'low')`,
    ),
  ],
);

export const projectExpenses = pgTable(
  "project_expenses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull().default("Other"),
    amountLkr: integer("amount_lkr").notNull(),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("project_expenses_project_idx").on(t.projectId)],
);

export const projectMilestones = pgTable(
  "project_milestones",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    dueDate: timestamp("due_date", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("project_milestones_project_idx").on(t.projectId)],
);

export const projectInvites = pgTable(
  "project_invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    invitedById: uuid("invited_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetIdentifier: text("target_identifier").notNull(),
    role: text("role").notNull(),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("project_invites_token_hash_idx").on(t.tokenHash),
    index("project_invites_project_idx").on(t.projectId),
    check(
      "project_invites_role_check",
      sql`role in ('mentor', 'lecturer')`,
    ),
  ],
);

export const projectActivityLogs = pgTable(
  "project_activity_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    detail: text("detail").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("project_activity_logs_project_idx").on(t.projectId, t.createdAt)],
);

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizerId: uuid("organizer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull(),
    university: text("university").notNull().default(""),
    district: text("district").notNull().default(""),
    venue: text("venue").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    description: text("description").notNull().default(""),
    ticketPriceLkr: integer("ticket_price_lkr").notNull().default(0),
    seatLimit: integer("seat_limit").notNull().default(100),
    seatsSold: integer("seats_sold").notNull().default(0),
    status: text("status").notNull().default("published"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("events_status_starts_idx").on(t.status, t.startsAt),
    check(
      "events_status_check",
      sql`status in ('published', 'pending', 'cancelled')`,
    ),
  ],
);

export const eventTickets = pgTable(
  "event_tickets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    ticketCode: text("ticket_code").notNull(),
    attendeeName: text("attendee_name").notNull().default(""),
    ticketType: text("ticket_type").notNull().default("General admission"),
    status: text("status").notNull().default("confirmed"),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("event_tickets_code_idx").on(t.ticketCode),
    index("event_tickets_event_user_idx").on(t.eventId, t.userId),
  ],
);

export const resources = pgTable(
  "resources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull().default("Electronic components"),
    mode: text("mode").notNull().default("lend"),
    condition: text("condition").notNull().default("good"),
    priceLkr: integer("price_lkr").notNull().default(0),
    university: text("university").notNull().default(""),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("available"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("resources_status_created_idx").on(t.status, t.createdAt),
    check(
      "resources_mode_check",
      sql`mode in ('sell', 'lend', 'exchange', 'free')`,
    ),
    check(
      "resources_status_check",
      sql`status in ('available', 'claimed', 'hidden')`,
    ),
  ],
);

export const borrowRequests = pgTable(
  "borrow_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    resourceId: uuid("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    requesterId: uuid("requester_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    message: text("message").notNull(),
    fromDate: text("from_date"),
    toDate: text("to_date"),
    contact: text("contact"),
    repliesJson: text("replies_json").notNull().default("[]"),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("borrow_requests_resource_idx").on(t.resourceId),
    check(
      "borrow_requests_status_check",
      sql`status in ('pending', 'accepted', 'declined', 'withdrawn')`,
    ),
  ],
);

export const newsPosts = pgTable(
  "news_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    section: text("section").notNull().default("news"),
    category: text("category").notNull().default("Campus News"),
    university: text("university").notNull().default(""),
    summary: text("summary").notNull().default(""),
    body: text("body").notNull(),
    tagsJson: text("tags_json").notNull().default("[]"),
    featured: boolean("featured").notNull().default(false),
    likesCount: integer("likes_count").notNull().default(0),
    status: text("status").notNull().default("published"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("news_posts_status_created_idx").on(t.status, t.createdAt),
    check("news_posts_status_check", sql`status in ('published', 'hidden')`),
  ],
);

export const newsLikes = pgTable(
  "news_likes",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => newsPosts.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.postId, t.userId] })],
);

export const newsComments = pgTable(
  "news_comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: uuid("post_id")
      .notNull()
      .references(() => newsPosts.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("news_comments_post_created_idx").on(t.postId, t.createdAt)],
);

export const chessGames = pgTable(
  "chess_games",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    whiteUserId: uuid("white_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    blackUserId: uuid("black_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    timeControlId: text("time_control_id")
      .notNull()
      .default("5"),
    movesJson: text("moves_json").notNull().default("[]"),
    whiteRemainingMs: integer("white_remaining_ms"),
    blackRemainingMs: integer("black_remaining_ms"),
    turnStartedAt: timestamp("turn_started_at", { withTimezone: true }),
    status: text("status").notNull().default("waiting"),
    result: text("result"),
    resultReason: text("result_reason"),
    drawOfferBy: text("draw_offer_by"),
    whiteLastSeenAt: timestamp("white_last_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    blackLastSeenAt: timestamp("black_last_seen_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("chess_games_status_idx").on(t.status, t.createdAt),
    check(
      "chess_games_status_check",
      sql`status in ('waiting', 'active', 'finished', 'abandoned')`,
    ),
  ],
);

export const savedLinks = pgTable(
  "saved_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    type: text("type").notNull().default("Website"),
    category: text("category").notNull().default(""),
    tagsJson: text("tags_json").notNull().default("[]"),
    pinned: boolean("pinned").notNull().default(false),
    favourite: boolean("favourite").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("saved_links_user_created_idx").on(t.userId, t.createdAt)],
);

export const studyResources = pgTable(
  "study_resources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    category: text("category").notNull().default("Lecture notes"),
    subject: text("subject").notNull().default(""),
    university: text("university").notNull().default(""),
    faculty: text("faculty").notNull().default(""),
    department: text("department").notNull().default(""),
    url: text("url").notNull(),
    tagsJson: text("tags_json").notNull().default("[]"),
    downloads: integer("downloads").notNull().default(0),
    status: text("status").notNull().default("published"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("study_resources_status_created_idx").on(t.status, t.createdAt),
    check(
      "study_resources_status_check",
      sql`status in ('published', 'pending', 'hidden')`,
    ),
  ],
);

export const projectMessages = pgTable(
  "project_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("project_messages_project_created_idx").on(t.projectId, t.createdAt)],
);

export const newsBookmarks = pgTable(
  "news_bookmarks",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: uuid("post_id")
      .notNull()
      .references(() => newsPosts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.postId] })],
);
