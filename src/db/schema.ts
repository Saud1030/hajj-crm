import type { Role } from "@/lib/roles";
import { pgTable, uuid, text, date, timestamp, numeric, uniqueIndex, boolean, jsonb, integer, index } from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const companyId = () => uuid("company_id").notNull();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const companies = pgTable("companies", { id: id(), name: text("name").notNull(), createdAt: createdAt() });

export const users = pgTable("users", {
  id: id(), companyId: companyId(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role").$type<Role>().notNull(),
  extraRoles: text("extra_roles").array().$type<Role[]>().notNull().default([]),
  personId: uuid("person_id"),
  active: boolean("active").notNull().default(true),
  resetRequestedAt: timestamp("reset_requested_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const lookups = pgTable("lookups", {
  id: id(), companyId: companyId(),
  kind: text("kind").$type<"country" | "city" | "nationality" | "expense_category" | "title">().notNull(),
  name: text("name").notNull(),
});

export const people = pgTable("people", {
  id: id(), companyId: companyId(),
  kind: text("kind").$type<"employee" | "guide">().notNull(),
  fullName: text("full_name").notNull(),
  nationalId: text("national_id").notNull(),
  phone: text("phone"),
  nationality: text("nationality"),
  city: text("city"),
  title: text("title"),
  status: text("status").$type<"active" | "inactive">().notNull().default("active"),
  photoUrl: text("photo_url"),
  notes: text("notes"),
  trackToken: text("track_token").unique(),
  departmentId: uuid("department_id"),
  idPhotoUrl: text("id_photo_url"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("people_company_national_id").on(t.companyId, t.nationalId)]);

export const applicants = pgTable("applicants", {
  id: id(), companyId: companyId(),
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  kind: text("kind").$type<"employee" | "guide">().notNull(),
  status: text("status").$type<"new" | "selected" | "interviewed" | "accepted" | "nominated" | "rejected" | "hired" | "terminated" | "resigned" | "ended">().notNull().default("new"),
  personId: uuid("person_id"),
  nationalId: text("national_id"),
  nationality: text("nationality"),
  city: text("city"),
  profession: text("profession"),
  title: text("title"),
  birthDate: date("birth_date"),
  idExpiry: date("id_expiry"),
  notes: text("notes"),
  vacancyId: uuid("vacancy_id"),
  employmentType: text("employment_type").$type<"permanent" | "temporary" | "contract">(),
  partnerCompanyId: uuid("partner_company_id"),
  projectId: uuid("project_id"),
  endDate: date("end_date"),
  fieldDate: date("field_date"),
  fieldTime: text("field_time"),
  fieldPlace: text("field_place"),
  photoUrl: text("photo_url"),
  idPhotoUrl: text("id_photo_url"),
  createdAt: createdAt(),
});

export const vacancies = pgTable("vacancies", {
  id: id(), companyId: companyId(),
  title: text("title").notNull(),
  kind: text("kind").$type<"employee" | "guide">().notNull(),
  city: text("city"),
  positions: numeric("positions", { precision: 6, scale: 0 }).notNull().default("1"),
  status: text("status").$type<"open" | "closed">().notNull().default("open"),
  createdAt: createdAt(),
});

export const interviewQuestions = pgTable("interview_questions", {
  id: id(), companyId: companyId(),
  question: text("question").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const interviewSlots = pgTable("interview_slots", {
  id: id(), companyId: companyId(),
  date: date("date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  capacity: numeric("capacity", { precision: 4, scale: 0 }).notNull().default("1"),
  location: text("location"),
});

export const interviewAppointments = pgTable("interview_appointments", {
  id: id(), companyId: companyId(),
  applicantId: uuid("applicant_id").notNull(),
  slotId: uuid("slot_id").notNull(),
  status: text("status").$type<"scheduled" | "done" | "cancelled">().notNull().default("scheduled"),
  createdAt: createdAt(),
});

export const interviews = pgTable("interviews", {
  id: id(), companyId: companyId(),
  applicantId: uuid("applicant_id").notNull(),
  result: text("result").$type<"pass" | "fail" | "hold">().notNull(),
  score: numeric("score", { precision: 5, scale: 0 }),
  answers: jsonb("answers").$type<{ question: string; rating: number; note: string }[]>().notNull(),
  notes: text("notes"),
  createdBy: uuid("created_by").notNull(),
  createdAt: createdAt(),
});

export const residencies = pgTable("residencies", {
  id: id(), companyId: companyId(),
  personId: uuid("person_id").notNull(),
  number: text("number").notNull(),
  expiryDate: date("expiry_date").notNull(),
  docUrl: text("doc_url"),
  restrictedAt: date("restricted_at"),
  restrictionReason: text("restriction_reason"),
});

export const contracts = pgTable("contracts", {
  id: id(), companyId: companyId(),
  personId: uuid("person_id").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  salary: numeric("salary", { precision: 12, scale: 2 }),
  docUrl: text("doc_url"),
});

export const entitlements = pgTable("entitlements", {
  id: id(), companyId: companyId(),
  personId: uuid("person_id").notNull(),
  item: text("item").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }),
  notes: text("notes"),
});

export const emergencies = pgTable("emergencies", {
  id: id(), companyId: companyId(),
  personId: uuid("person_id").notNull(),
  type: text("type").notNull(),
  date: date("date").notNull(),
  description: text("description"),
  status: text("status").$type<"open" | "closed">().notNull().default("open"),
});

export const projects = pgTable("projects", {
  id: id(), companyId: companyId(),
  name: text("name").notNull(),
  startDate: date("start_date"),
  endDate: date("end_date"),
  status: text("status").$type<"active" | "done">().notNull().default("active"),
  partnerCompanyId: uuid("partner_company_id"),
  amount: numeric("amount", { precision: 14, scale: 2 }),
});

export const projectAssignments = pgTable("project_assignments", {
  id: id(), companyId: companyId(),
  projectId: uuid("project_id").notNull(),
  personId: uuid("person_id").notNull(),
}, (t) => [uniqueIndex("assign_unique").on(t.projectId, t.personId)]);

export const attendance = pgTable("attendance", {
  id: id(), companyId: companyId(),
  personId: uuid("person_id").notNull(),
  projectId: uuid("project_id"),
  workDate: date("work_date").notNull(),
  checkIn: timestamp("check_in", { withTimezone: true }).notNull(),
  checkOut: timestamp("check_out", { withTimezone: true }),
  location: text("location"),
});

export const violations = pgTable("violations", {
  id: id(), companyId: companyId(),
  personId: uuid("person_id").notNull(),
  date: date("date").notNull(),
  description: text("description").notNull(),
  penaltyAmount: numeric("penalty_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  fineTypeId: uuid("fine_type_id"),
});

export const fineTypes = pgTable("fine_types", {
  id: id(), companyId: companyId(),
  name: text("name").notNull(),
  defaultAmount: numeric("default_amount", { precision: 12, scale: 2 }).notNull().default("0"),
});

export const expenses = pgTable("expenses", {
  id: id(), companyId: companyId(),
  personId: uuid("person_id"),
  projectId: uuid("project_id"),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  date: date("date").notNull(),
  category: text("category"),
  description: text("description"),
});

export const uniforms = pgTable("uniforms", {
  id: id(), companyId: companyId(),
  personId: uuid("person_id").notNull(),
  item: text("item").notNull(),
  size: text("size"),
  issuedAt: date("issued_at").notNull(),
  returnedAt: date("returned_at"),
  printedAt: date("printed_at"),
});

export const tasks = pgTable("tasks", {
  id: id(), companyId: companyId(),
  title: text("title").notNull(),
  description: text("description"),
  startDate: date("start_date"),
  dueDate: date("due_date"),
  assigneeUserId: uuid("assignee_user_id"),
  status: text("status").$type<"open" | "done">().notNull().default("open"),
  reminderAt: date("reminder_at"),
});

export const communications = pgTable("communications", {
  id: id(), companyId: companyId(),
  personId: uuid("person_id").notNull(),
  note: text("note").notNull(),
  createdBy: uuid("created_by").notNull(),
  createdAt: createdAt(),
});

export const locations = pgTable("locations", {
  id: id(), companyId: companyId(),
  personId: uuid("person_id").notNull(),
  lat: numeric("lat", { precision: 9, scale: 6 }).notNull(),
  lng: numeric("lng", { precision: 9, scale: 6 }).notNull(),
  accuracy: numeric("accuracy", { precision: 9, scale: 1 }),
  source: text("source").$type<"checkin" | "checkout" | "live">().notNull(),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
});

export const messages = pgTable("messages", {
  id: id(), companyId: companyId(),
  audience: text("audience").$type<"all" | "employee" | "guide" | "person">().notNull(),
  body: text("body").notNull(),
  recipientIds: jsonb("recipient_ids").$type<string[]>().notNull(),
  createdBy: uuid("created_by").notNull(),
  createdAt: createdAt(),
});

export const vehicles = pgTable("vehicles", {
  id: id(), companyId: companyId(),
  plate: text("plate").notNull(),
  kind: text("kind").notNull(),
  model: text("model"),
  year: text("year"),
  status: text("status").$type<"available" | "assigned" | "maintenance">().notNull().default("available"),
  currentPersonId: uuid("current_person_id"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("vehicles_company_plate").on(t.companyId, t.plate)]);

export const handovers = pgTable("handovers", {
  id: id(), companyId: companyId(),
  kind: text("kind").$type<"delivery" | "receipt">().notNull(),
  vehicleId: uuid("vehicle_id"),
  itemName: text("item_name"),
  personId: uuid("person_id").notNull(),
  date: date("date").notNull(),
  notes: text("notes"),
  createdBy: uuid("created_by").notNull(),
  createdAt: createdAt(),
});

export const partnerCompanies = pgTable("partner_companies", {
  id: id(), companyId: companyId(),
  name: text("name").notNull(),
  contactName: text("contact_name"),
  phone: text("phone"),
  createdAt: createdAt(),
});

export const offices = pgTable("offices", {
  id: id(), companyId: companyId(),
  name: text("name").notNull(),
  city: text("city"),
  address: text("address"),
  phone: text("phone"),
  managerPersonId: uuid("manager_person_id"),
});

export const departments = pgTable("departments", {
  id: id(), companyId: companyId(),
  name: text("name").notNull(),
  officeId: uuid("office_id"),
  headPersonId: uuid("head_person_id"),
});

export const teams = pgTable("teams", {
  id: id(), companyId: companyId(),
  name: text("name").notNull(),
  projectId: uuid("project_id"),
  leaderPersonId: uuid("leader_person_id"),
});

export const teamMembers = pgTable("team_members", {
  id: id(), companyId: companyId(),
  teamId: uuid("team_id").notNull(),
  personId: uuid("person_id").notNull(),
}, (t) => [uniqueIndex("team_members_unique").on(t.teamId, t.personId)]);

/** One shared, capacity-limited registration link: candidates self-register until `used` reaches `capacity`. */
export const registrationLinks = pgTable("registration_links", {
  id: id(), companyId: companyId(),
  token: text("token").notNull().unique(),
  kind: text("kind").$type<"employee" | "guide">().notNull().default("employee"),
  capacity: integer("capacity").notNull(),
  used: integer("used").notNull().default(0),
  active: boolean("active").notNull().default(true),
  partnerCompanyId: uuid("partner_company_id"),
  projectId: uuid("project_id"),
  createdAt: createdAt(),
});

/** Self-service account requests from the login page; nothing can sign in until an admin approves. */
export const accountRequests = pgTable("account_requests", {
  id: id(), companyId: companyId(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("pending"),
  createdAt: createdAt(),
});

/** Performance rating of a person by management (each score 1-5; overall is their average). */
export const evaluations = pgTable("evaluations", {
  id: id(), companyId: companyId(),
  personId: uuid("person_id").notNull(),
  evaluatorUserId: uuid("evaluator_user_id").notNull(),
  evaluatorName: text("evaluator_name").notNull(),
  date: date("date").notNull(),
  commitment: integer("commitment").notNull(),
  performance: integer("performance").notNull(),
  teamwork: integer("teamwork").notNull(),
  behavior: integer("behavior").notNull(),
  notes: text("notes"),
  createdAt: createdAt(),
});

export const settings = pgTable("settings", {
  id: id(), companyId: companyId(),
  key: text("key").notNull(),
  value: text("value").notNull(),
}, (t) => [uniqueIndex("settings_unique").on(t.companyId, t.key)]);

export const whatsappLog = pgTable("whatsapp_log", {
  id: id(), companyId: companyId(),
  applicantId: uuid("applicant_id"),
  phone: text("phone"),
  event: text("event").notNull(),
  body: text("body").notNull(),
  mode: text("mode").$type<"auto" | "manual">().notNull(),
  status: text("status").$type<"sent" | "failed">().notNull(),
  error: text("error"),
  createdAt: createdAt(),
});

/** Sliding-window counter for sign-in style attempts (login, booking proof, OTP sends). */
export const authAttempts = pgTable("auth_attempts", {
  id: id(),
  key: text("key").notNull(),
  createdAt: createdAt(),
}, (t) => [index("auth_attempts_key").on(t.key, t.createdAt)]);

/** One-time codes for applicants signing in with their ID number. Only a keyed hash is stored. */
export const otpCodes = pgTable("otp_codes", {
  id: id(), companyId: companyId(),
  applicantId: uuid("applicant_id").notNull(),
  codeHash: text("code_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  attempts: integer("attempts").notNull().default(0),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: createdAt(),
});
