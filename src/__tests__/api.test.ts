import { newDb } from "pg-mem";
import bcrypt from "bcryptjs";
import { setPool } from "../lib/db";

jest.mock("next-auth/next", () => ({ getServerSession: jest.fn() }));

import { getServerSession } from "next-auth/next";
import { GET as getTasks, POST as postTask } from "../app/api/tasks/route";
import { PATCH as patchTask, DELETE as deleteTask } from "../app/api/tasks/[id]/route";
import { POST as register } from "../app/api/auth/register/route";

const DDL = `CREATE TABLE users (id uuid PRIMARY KEY, email text NOT NULL UNIQUE, password_hash text NOT NULL, created_at timestamp, updated_at timestamp, timezone text);CREATE TABLE tasks (id uuid PRIMARY KEY, user_id uuid NOT NULL, title text NOT NULL, description text, due_date timestamp, priority varchar(10) NOT NULL, is_completed boolean NOT NULL, completed_at timestamp, created_at timestamp, updated_at timestamp, version integer NOT NULL);CREATE INDEX idx_tasks_user_id ON tasks(user_id);CREATE INDEX idx_tasks_user_due_date ON tasks(user_id, due_date);CREATE INDEX idx_tasks_user_completed ON tasks(user_id, is_completed);`;

const UID = "44444444-aaaa-bbbb-cccc-444444444444";
const OTHER = "55555555-aaaa-bbbb-cccc-555555555555";

let db: any;
let pool: any;

beforeAll(async () => {
  db = newDb();
  DDL.split(";").map((s) => s.trim()).filter(Boolean).forEach((s) => db.public.none(s));
  const { Pool } = db.adapters.createPg();
  pool = new Pool();
  setPool(pool);
});

function sessionMock(u: { id: string; email: string } | null): void {
  (getServerSession as jest.Mock).mockResolvedValue(
    u ? { user: { id: u.id, email: u.email } } : null
  );
}

function jsonReq(method: string, url: string, body?: any): Request {
  return new Request(url, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: body === undefined ? {} : { "content-type": "application/json" },
  });
}

function ctx(id: string): any {
  return { params: Promise.resolve({ id }) };
}

async function createTaskTitle(title: string, extra: any = {}): Promise<string> {
  const res = await postTask(jsonReq("POST", "http://x/api/tasks", { title, ...extra }));
  expect(res.status).toBe(201);
  return (await res.json()).id;
}

beforeEach(async () => {
  await pool.query(`DELETE FROM tasks`);
  await pool.query(`DELETE FROM users`);
  const now = new Date().toISOString();
  await pool.query(
    `INSERT INTO users (id, email, password_hash, created_at, updated_at, timezone) VALUES ($1, $2, $3, $4, $4, 'UTC')`,
    [UID, "u@e.com", "x", now]
  );
  await pool.query(
    `INSERT INTO users (id, email, password_hash, created_at, updated_at, timezone) VALUES ($1, $2, $3, $4, $4, 'UTC')`,
    [OTHER, "o@e.com", "x", now]
  );
});

// covers: R1 — registering creates a user whose credentials verify (Auth.js adapter).
test("register creates a user and credentials verify", async () => {
  const res = await register(
    jsonReq("POST", "http://x/api/auth/register", { email: "new@e.com", password: "secret123" })
  );
  expect(res.status).toBe(201);
  const { rows } = await pool.query(`SELECT * FROM users WHERE email = $1`, ["new@e.com"]);
  expect(rows.length).toBe(1);
  expect(await bcrypt.compare("secret123", rows[0].password_hash)).toBe(true);
});

// covers: R2 — unauthenticated requests to /api/tasks return 401.
test("unauthenticated /api/tasks returns 401", async () => {
  sessionMock(null);
  expect((await getTasks(jsonReq("GET", "http://x/api/tasks"))).status).toBe(401);
  expect((await postTask(jsonReq("POST", "http://x/api/tasks", { title: "x" }))).status).toBe(401);
});

// covers: R6 — POST validates that title is present and priority is valid.
test("POST validates title and priority", async () => {
  sessionMock({ id: UID, email: "u@e.com" });
  expect((await postTask(jsonReq("POST", "http://x/api/tasks", {}))).status).toBe(400);
  expect((await postTask(jsonReq("POST", "http://x/api/tasks", { title: "x", priority: "bogus" }))).status).toBe(400);
  expect((await postTask(jsonReq("POST", "http://x/api/tasks", { title: "ok", priority: "low" }))).status).toBe(201);
});

// covers: R4, R5 — GET filters today (timezone) and completed correctly.
test("GET filters today and completed", async () => {
  sessionMock({ id: UID, email: "u@e.com" });
  await postTask(jsonReq("POST", "http://x/api/tasks", { title: "today", dueDate: new Date().toISOString(), priority: "high" }));
  await postTask(jsonReq("POST", "http://x/api/tasks", { title: "up", dueDate: new Date(Date.now() + 3 * 86400000).toISOString() }));
  const doneId = await createTaskTitle("done");
  await patchTask(jsonReq("PATCH", `http://x/api/tasks/${doneId}`, { version: 1, isCompleted: true }), ctx(doneId));

  const tj = await (await getTasks(jsonReq("GET", "http://x/api/tasks?filter=today"))).json();
  expect(tj.tasks.some((t: any) => t.title === "today")).toBe(true);
  expect(tj.tasks.some((t: any) => t.title === "up")).toBe(false);

  const cj = await (await getTasks(jsonReq("GET", "http://x/api/tasks?filter=completed"))).json();
  expect(cj.tasks.some((t: any) => t.title === "done")).toBe(true);
});

// covers: R7 — PATCH enforces ownership and returns 403 for a foreign task.
test("PATCH enforces ownership (403 for a foreign task)", async () => {
  sessionMock({ id: UID, email: "u@e.com" });
  const id = await createTaskTitle("mine");
  sessionMock({ id: OTHER, email: "o@e.com" });
  const res = await patchTask(jsonReq("PATCH", `http://x/api/tasks/${id}`, { version: 1, title: "hax" }), ctx(id));
  expect(res.status).toBe(403);
});

// covers: R8 — PATCH returns 409 on a version mismatch.
test("PATCH returns 409 on version mismatch", async () => {
  sessionMock({ id: UID, email: "u@e.com" });
  const id = await createTaskTitle("v");
  const res = await patchTask(jsonReq("PATCH", `http://x/api/tasks/${id}`, { version: 999, title: "x" }), ctx(id));
  expect(res.status).toBe(409);
});

// covers: R9 — DELETE removes the task from the database.
test("DELETE removes the task", async () => {
  sessionMock({ id: UID, email: "u@e.com" });
  const id = await createTaskTitle("del");
  const res = await deleteTask(jsonReq("DELETE", `http://x/api/tasks/${id}`), ctx(id));
  expect(res.status).toBe(204);
  const { rows } = await pool.query(`SELECT * FROM tasks WHERE id = $1`, [id]);
  expect(rows.length).toBe(0);
});
