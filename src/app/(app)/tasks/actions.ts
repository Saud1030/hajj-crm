"use server";
import { and, eq, lte, desc, isNotNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { tasks, communications, people, users } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import { todayInRiyadh } from "@/lib/expiry";
import type { FormState } from "@/components/ActionForm";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export type TaskInput = { title: string; description?: string; startDate?: string; dueDate?: string; reminderAt?: string; assigneeUserId?: string };
export async function createTask(i: TaskInput) {
  const s = await requireRole("admin", "data_entry");
  if (!i.title?.trim()) return { ok: false as const, error: "العنوان مطلوب" };
  const d = (v?: string) => (v && v.trim() ? v.trim() : null);
  const [start, due, rem] = [d(i.startDate), d(i.dueDate), d(i.reminderAt)];
  if ([start, due, rem].some((v) => v && !DATE.test(v))) return { ok: false as const, error: "التاريخ غير صحيح" };
  if (start && due && due < start) return { ok: false as const, error: "تاريخ النهاية يجب أن يكون بعد تاريخ البداية" };
  let assignee = s.userId;
  if (d(i.assigneeUserId)) {
    const [u] = await db.select({ id: users.id }).from(users).where(and(eq(users.id, i.assigneeUserId!), eq(users.companyId, s.companyId)));
    if (!u) return { ok: false as const, error: "المسؤول غير موجود" };
    assignee = u.id;
  }
  await db.insert(tasks).values({ companyId: s.companyId, title: i.title.trim(), description: d(i.description), startDate: start, dueDate: due, reminderAt: rem, assigneeUserId: assignee });
  return { ok: true as const };
}
export async function completeTask(id: string) {
  const s = await requireRole("admin", "data_entry");
  await db.update(tasks).set({ status: "done" }).where(and(eq(tasks.id, id), eq(tasks.companyId, s.companyId)));
  revalidatePath("/tasks");
}
export async function listTasks() {
  const s = await requireRole("admin", "data_entry");
  return db.select({ id: tasks.id, title: tasks.title, description: tasks.description, startDate: tasks.startDate, dueDate: tasks.dueDate, reminderAt: tasks.reminderAt, status: tasks.status, assigneeName: users.name })
    .from(tasks).leftJoin(users, eq(users.id, tasks.assigneeUserId)).where(eq(tasks.companyId, s.companyId)).orderBy(desc(tasks.dueDate));
}
export async function listAssignees() {
  const s = await requireRole("admin", "data_entry");
  return db.select({ id: users.id, name: users.name }).from(users).where(and(eq(users.companyId, s.companyId), eq(users.active, true)));
}
/** Open tasks whose reminder date has arrived (Riyadh time). */
export async function dueTasks(today = todayInRiyadh()) {
  const s = await requireRole("admin", "data_entry");
  return db.select().from(tasks).where(and(eq(tasks.companyId, s.companyId), eq(tasks.status, "open"), isNotNull(tasks.reminderAt), lte(tasks.reminderAt, today)));
}
export async function logCommunication(i: { personId: string; note: string }) {
  const s = await requireRole("admin", "data_entry");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  if (!i.note?.trim()) return { ok: false as const, error: "الملاحظة مطلوبة" };
  await db.insert(communications).values({ companyId: s.companyId, personId: i.personId, note: i.note.trim(), createdBy: s.userId });
  return { ok: true as const };
}
export async function listCommunications() {
  const s = await requireRole("admin", "data_entry");
  return db.select({ id: communications.id, note: communications.note, createdAt: communications.createdAt, createdBy: communications.createdBy, personName: people.fullName })
    .from(communications).innerJoin(people, eq(people.id, communications.personId)).where(eq(communications.companyId, s.companyId)).orderBy(desc(communications.createdAt));
}
export async function createTaskAction(_p: FormState, fd: FormData): Promise<FormState> {
  const g = (k: string) => String(fd.get(k) ?? "");
  const r = await createTask({ title: g("title"), description: g("description"), startDate: g("startDate"), dueDate: g("dueDate"), reminderAt: g("reminderAt"), assigneeUserId: g("assigneeUserId") });
  if (r.ok) revalidatePath("/tasks");
  return r;
}
export async function logCommunicationAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await logCommunication({ personId: String(fd.get("personId")), note: String(fd.get("note")) });
  if (r.ok) revalidatePath("/tasks");
  return r;
}
/** Deletes one completed task (open tasks are never deleted this way). */
export async function deleteTask(id: string) {
  const s = await requireRole("admin", "data_entry");
  const r = await db.delete(tasks).where(and(eq(tasks.id, id), eq(tasks.companyId, s.companyId), eq(tasks.status, "done"))).returning({ id: tasks.id });
  revalidatePath("/tasks");
  return { deleted: r.length };
}
/** Deletes every completed task of the company. */
export async function deleteDoneTasks() {
  const s = await requireRole("admin", "data_entry");
  const r = await db.delete(tasks).where(and(eq(tasks.companyId, s.companyId), eq(tasks.status, "done"))).returning({ id: tasks.id });
  revalidatePath("/tasks");
  return { deleted: r.length };
}
export async function completeTaskForm(id: string) { await completeTask(id); }
export async function deleteTaskForm(id: string) { await deleteTask(id); }
export async function deleteDoneTasksForm() { await deleteDoneTasks(); }
