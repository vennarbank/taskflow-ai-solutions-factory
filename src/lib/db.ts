import { Pool } from "pg";
import { v4 as uuidv4 } from "uuid";
import bcrypt from "bcryptjs";

// Minimal duck-typed pool so the same data layer can run against a real
// `pg` Pool (production) or the pg-mem test Pool without type friction.
export interface PoolLike {
  query(
    text: string,
    values?: any[]
  ): Promise<{ rows: any[]; rowCount: number | null }>;
  end?(): Promise<void>;
}

export type Priority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: Priority;
  isCompleted: boolean;
  completedAt: string | null;
  version: number;
  createdAt?: string;
}

export interface TaskListResult {
  tasks: Task[];
  total: number;
  page: number;
  limit: number;
}

export type UpdateResult =
  | { ok: true; task: Task }
  | { ok: false; reason: "not-found" | "conflict"; task?: Task };

let pool: PoolLike | null = null;

export function getPool(): PoolLike {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
    }) as unknown as PoolLike;
  }
  return pool;
}

export function setPool(newPool: PoolLike): void {
  pool = newPool;
}

export async function closeDb(): Promise<void> {
  if (pool && typeof pool.end === "function") {
    await pool.end();
    pool = null;
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toIso(value: any): string | null {
  if (value === null || value === undefined) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function mapTask(r: any): Task {
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? null,
    dueDate: toIso(r.due_date),
    priority: r.priority,
    isCompleted: Boolean(r.is_completed),
    completedAt: toIso(r.completed_at),
    version: Number(r.version),
    createdAt: toIso(r.created_at) ?? undefined,
  };
}

// Start-of-day (UTC ms) for the given IANA timezone. The "today" boundary is
// always computed in the user's local calendar so it stays correct regardless
// of server time.
function localDayStartUtcMs(timezone: string | null): number {
  const tz = timezone || "UTC";
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date()); // YYYY-MM-DD
  return new Date(`${ymd}T00:00:00Z`).getTime();
}

// ---------------------------------------------------------------------------
// Task CRUD (ownership enforced via user_id, never from client input)
// ---------------------------------------------------------------------------

export async function createTask(
  userId: string,
  data: {
    title: string;
    description?: string | null;
    dueDate?: string | null;
    priority?: Priority;
  }
): Promise<Task> {
  const p = getPool();
  const now = new Date().toISOString();
  const id = uuidv4();
  const { rows } = await p.query(
    `INSERT INTO tasks
       (id, user_id, title, description, due_date, priority, is_completed, created_at, updated_at, version)
     VALUES ($1, $2, $3, $4, $5, $6, false, $7, $7, 1)
     RETURNING *`,
    [
      id,
      userId,
      data.title,
      data.description ?? null,
      data.dueDate ?? null,
      data.priority ?? "medium",
      now,
    ]
  );
  return mapTask(rows[0]);
}

export async function getTasks(
  userId: string,
  filter: string,
  page: number,
  limit: number,
  timezone: string | null
): Promise<TaskListResult> {
  const p = getPool();
  const { rows } = await p.query(`SELECT * FROM tasks WHERE user_id = $1`, [userId]);

  let list = rows.map(mapTask);

  if (filter === "today" || filter === "upcoming") {
    const dayStart = localDayStartUtcMs(timezone);
    const dayEnd = dayStart + 86_400_000;
    if (filter === "today") {
      list = list.filter((t) => {
        if (t.isCompleted || !t.dueDate) return false;
        const ms = new Date(t.dueDate).getTime();
        return ms >= dayStart && ms < dayEnd;
      });
    } else {
      list = list.filter((t) => {
        if (t.isCompleted || !t.dueDate) return false;
        return new Date(t.dueDate).getTime() >= dayEnd;
      });
    }
  } else if (filter === "completed") {
    list = list.filter((t) => t.isCompleted);
  }

  // Stable ordering: due-date ascending, nulls last (kept in JS so the SQL
  // stays dialect-portable for pg-mem).
  list.sort((a, b) => {
    const av = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
    const bv = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
    return av - bv;
  });

  const total = list.length;
  const start = (page - 1) * limit;
  return { tasks: list.slice(start, start + limit), total, page, limit };
}

export async function updateTaskOwned(
  id: string,
  userId: string,
  data: {
    title?: string;
    description?: string | null;
    dueDate?: string | null;
    priority?: Priority;
    isCompleted?: boolean;
  },
  version: number
): Promise<UpdateResult> {
  const p = getPool();
  const sel = await p.query(`SELECT * FROM tasks WHERE id = $1 AND user_id = $2`, [id, userId]);
  if (!sel.rows.length) return { ok: false, reason: "not-found" };

  const existing = sel.rows[0];
  if (Number(existing.version) !== Number(version)) {
    return { ok: false, reason: "conflict", task: mapTask(existing) };
  }

  const sets: string[] = [];
  const vals: any[] = [];
  let idx = 1;
  const now = new Date().toISOString();
  if (data.title !== undefined) { sets.push(`title = $${idx++}`); vals.push(data.title); }
  if (data.description !== undefined) { sets.push(`description = $${idx++}`); vals.push(data.description); }
  if (data.dueDate !== undefined) { sets.push(`due_date = $${idx++}`); vals.push(data.dueDate); }
  if (data.priority !== undefined) { sets.push(`priority = $${idx++}`); vals.push(data.priority); }
  if (data.isCompleted !== undefined) {
    sets.push(`is_completed = $${idx++}`); vals.push(Boolean(data.isCompleted));
    sets.push(`completed_at = $${idx++}`); vals.push(Boolean(data.isCompleted) ? now : null);
  }
  sets.push(`version = $${idx++}`); vals.push(Number(existing.version) + 1);
  sets.push(`updated_at = $${idx++}`); vals.push(now);
  vals.push(id, userId);

  const upd = await p.query(
    `UPDATE tasks SET ${sets.join(", ")} WHERE id = $${idx} AND user_id = $${idx + 1} RETURNING *`,
    vals
  );
  if (!upd.rows.length) return { ok: false, reason: "conflict", task: mapTask(existing) };
  return { ok: true, task: mapTask(upd.rows[0]) };
}

export async function deleteTaskOwned(id: string, userId: string): Promise<boolean> {
  const p = getPool();
  const { rowCount } = await p.query(
    `DELETE FROM tasks WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return (rowCount ?? 0) > 0;
}

// ---------------------------------------------------------------------------
// Auth.js adapter functions (operate on the `users` table)
// ---------------------------------------------------------------------------

export async function adapterCreateUser(data: {
  email: string;
  password: string;
  name?: string;
  timezone?: string | null;
}): Promise<any> {
  const p = getPool();
  const password_hash = await bcrypt.hash(data.password, 10);
  const now = new Date().toISOString();
  const { rows } = await p.query(
    `INSERT INTO users (id, email, password_hash, created_at, updated_at, timezone)
     VALUES ($1, $2, $3, $4, $4, $5) RETURNING *`,
    [uuidv4(), data.email, password_hash, now, data.timezone ?? null]
  );
  return rows[0];
}

export async function adapterGetUserById(id: string): Promise<any> {
  const p = getPool();
  const { rows } = await p.query(
    `SELECT id, email, password_hash, created_at, updated_at, timezone FROM users WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function adapterGetUserByEmail(email: string): Promise<any> {
  const p = getPool();
  const { rows } = await p.query(
    `SELECT id, email, password_hash, created_at, updated_at, timezone FROM users WHERE email = $1`,
    [email]
  );
  return rows[0] ?? null;
}

export async function adapterUpdateUser(
  id: string,
  data: { email?: string; timezone?: string | null }
): Promise<any> {
  const p = getPool();
  if (data.email === undefined && data.timezone === undefined) {
    return adapterGetUserById(id);
  }
  const sets: string[] = [];
  const vals: any[] = [];
  let idx = 1;
  if (data.email !== undefined) { sets.push(`email = $${idx++}`); vals.push(data.email); }
  if (data.timezone !== undefined) { sets.push(`timezone = $${idx++}`); vals.push(data.timezone); }
  sets.push(`updated_at = $${idx++}`); vals.push(new Date().toISOString());
  vals.push(id);
  const { rows } = await p.query(
    `UPDATE users SET ${sets.join(", ")} WHERE id = $${idx} RETURNING *`,
    vals
  );
  return rows[0] ?? null;
}

export async function adapterDeleteUser(id: string): Promise<void> {
  const p = getPool();
  await p.query(`DELETE FROM users WHERE id = $1`, [id]);
}
