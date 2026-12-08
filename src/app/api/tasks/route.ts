import { getServerSession } from "next-auth/next";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { getPool, getTasks, createTask, Priority } from "@/lib/db";

export const dynamic = "force-dynamic";

const PRIORITIES: string[] = ["low", "medium", "high"];

async function sessionUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

export async function GET(req: Request) {
  const userId = await sessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const filter = url.searchParams.get("filter") ?? "all";
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get("limit") ?? "50", 10) || 50));

  const p = getPool();
  const tz = await p.query(`SELECT timezone FROM users WHERE id = $1`, [userId]);
  const timezone = tz.rows[0]?.timezone ?? null;

  const result = await getTasks(userId, filter, page, limit, timezone);
  return NextResponse.json({
    tasks: result.tasks,
    total: result.total,
    page: result.page,
    limit: result.limit,
  });
}

export async function POST(req: Request) {
  const userId = await sessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json body" }, { status: 400 });
  }

  const title = (body?.title ?? "").toString().trim();
  if (!title) return NextResponse.json({ error: "title is required" }, { status: 400 });

  const priority: Priority = body?.priority ?? "medium";
  if (!PRIORITIES.includes(priority)) {
    return NextResponse.json({ error: "priority must be low, medium, or high" }, { status: 400 });
  }

  let dueDate: string | null = null;
  if (body?.dueDate) {
    const d = new Date(body.dueDate);
    if (Number.isNaN(d.getTime())) {
      return NextResponse.json({ error: "invalid dueDate" }, { status: 400 });
    }
    dueDate = d.toISOString();
  }

  const task = await createTask(userId, {
    title,
    description: body?.description ?? null,
    dueDate,
    priority,
  });
  return NextResponse.json(task, { status: 201 });
}
