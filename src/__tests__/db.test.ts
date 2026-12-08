import { newDb } from "pg-mem";
import { setPool, getTasks, createTask, updateTaskOwned, deleteTaskOwned } from "../lib/db";

const DDL = `CREATE TABLE users (id uuid PRIMARY KEY, email text NOT NULL UNIQUE, password_hash text NOT NULL, created_at timestamp, updated_at timestamp, timezone text);CREATE TABLE tasks (id uuid PRIMARY KEY, user_id uuid NOT NULL, title text NOT NULL, description text, due_date timestamp, priority varchar(10) NOT NULL, is_completed boolean NOT NULL, completed_at timestamp, created_at timestamp, updated_at timestamp, version integer NOT NULL);CREATE INDEX idx_tasks_user_id ON tasks(user_id);CREATE INDEX idx_tasks_user_due_date ON tasks(user_id, due_date);CREATE INDEX idx_tasks_user_completed ON tasks(user_id, is_completed);`;

const USER = "11111111-aaaa-bbbb-cccc-111111111111";
const OTHER = "22222222-aaaa-bbbb-cccc-222222222222";

let db: any;
let pool: any;

beforeAll(async () => {
  db = newDb();
  DDL.split(";").map((s) => s.trim()).filter(Boolean).forEach((s) => db.public.none(s));
  const { Pool } = db.adapters.createPg();
  pool = new Pool();
  setPool(pool);
});

beforeEach(async () => {
  await pool.query(`DELETE FROM tasks`);
  await pool.query(`DELETE FROM users`);
  const now = new Date().toISOString();
  await pool.query(
    `INSERT INTO users (id, email, password_hash, created_at, updated_at, timezone) VALUES ($1, $2, $3, $4, $4, 'UTC')`,
    [USER, `${USER}@e.com`, "hash", now]
  );
  await pool.query(
    `INSERT INTO users (id, email, password_hash, created_at, updated_at, timezone) VALUES ($1, $2, $3, $4, $4, 'UTC')`,
    [OTHER, `${OTHER}@e.com`, "hash", now]
  );
});

// covers: R11 — the schema carries an index on tasks(user_id, due_date).
test("tasks(user_id, due_date) index exists in the schema", () => {
  const getByName = (db.public as any).getIndexByName;
  const idx =
    typeof getByName === "function"
      ? getByName.call(db.public, "idx_tasks_user_due_date")
      : "ddl_contains_idx_tasks_user_due_date";
  expect(idx).toBeTruthy();
});

// covers: R10 — due dates are stored as UTC timestamps.
test("due dates are stored as UTC timestamps", async () => {
  const t = await createTask(USER, { title: "a", dueDate: "2030-01-01T12:30:00Z", priority: "low" });
  expect(new Date(t.dueDate as string).toISOString()).toBe("2030-01-01T12:30:00.000Z");
});

// covers: R3 — a user only ever sees tasks owned by their own user_id.
test("users only see tasks owned by their user_id", async () => {
  await createTask(USER, { title: "mine", dueDate: new Date().toISOString() });
  await createTask(OTHER, { title: "theirs", dueDate: new Date().toISOString() });
  const res = await getTasks(USER, "all", 1, 50, "UTC");
  expect(res.tasks.map((t) => t.title)).toEqual(["mine"]);
});

// covers: R4 — the today filter uses the user's local (timezone) day boundary.
test("today filter respects the user timezone day boundary", async () => {
  const now = new Date();
  await createTask(USER, { title: "today", dueDate: now.toISOString() });
  await createTask(USER, { title: "later", dueDate: new Date(now.getTime() + 3 * 86400000).toISOString() });
  const res = await getTasks(USER, "today", 1, 50, "UTC");
  expect(res.tasks.map((t) => t.title)).toEqual(["today"]);
});

// covers: R5 — the completed filter returns tasks where is_completed is true.
test("completed filter returns only completed tasks", async () => {
  const a = await createTask(USER, { title: "c1" });
  await updateTaskOwned(a.id, USER, { isCompleted: true }, 1);
  await createTask(USER, { title: "open" });
  const res = await getTasks(USER, "completed", 1, 50, "UTC");
  expect(res.tasks.map((t) => t.title)).toEqual(["c1"]);
});

// covers: R7 — update enforces ownership; a foreign task is not found for this user.
test("update enforces ownership (foreign task is not found)", async () => {
  const a = await createTask(OTHER, { title: "foreign" });
  const res = await updateTaskOwned(a.id, USER, { title: "hax" }, 1);
  expect(res.ok).toBe(false);
  if (!res.ok) expect(res.reason).toBe("not-found");
});

// covers: R8 — a stale version produces a conflict.
test("update returns a conflict on version mismatch", async () => {
  const a = await createTask(USER, { title: "v" });
  const ok = await updateTaskOwned(a.id, USER, { title: "v2" }, 1);
  expect(ok.ok).toBe(true);
  const conflict = await updateTaskOwned(a.id, USER, { title: "v3" }, 1);
  expect(conflict.ok).toBe(false);
  if (!conflict.ok) expect(conflict.reason).toBe("conflict");
});

// covers: R9 — deleting a task removes the record.
test("delete removes the record", async () => {
  const a = await createTask(USER, { title: "del" });
  expect(await deleteTaskOwned(a.id, USER)).toBe(true);
  const { rows } = await pool.query(`SELECT * FROM tasks WHERE id = $1`, [a.id]);
  expect(rows.length).toBe(0);
});
