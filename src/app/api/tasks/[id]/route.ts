import { getServerSession } from "next-auth/next";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { updateTaskOwned, deleteTaskOwned, Priority } from "@/lib/db";

export const dynamic = "force-dynamic";

const PRIORITIES: string[] = ["low", "medium", "high"];

async function sessionUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await sessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await ctx.params;

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json body" }, { status: 400 });
  }

  if (body?.version === undefined || body?.version === null) {
    return NextResponse.json({ error: "version is required" }, { status: 400 });
  }
  if (body?.priority !== undefined && !PRIORITIES.includes(body.priority)) {
    return NextResponse.json({ error: "priority must be low, medium, or high" }, { status: 400 });
  }

  const data: {
    title?: string;
    description?: string | null;
    dueDate?: string | null;
    priority?: Priority;
    isCompleted?: boolean;
  } = {};
  if (body.title !== undefined) data.title = String(body.title).trim();
  if (body.description !== undefined) data.description = body.description;
  if (body.dueDate !== undefined) {
    if (body.dueDate === null) {
      data.dueDate = null;
    } else {
      const d = new Date(body.dueDate);
      if (Number.isNaN(d.getTime())) return NextResponse.json({ error: "invalid dueDate" }, { status: 400 });
      data.dueDate = d.toISOString();
    }
  }
  if (body.priority !== undefined) data.priority = body.priority;
  if (body.isCompleted !== undefined) data.isCompleted = Boolean(body.isCompleted);

  const result = await updateTaskOwned(id, userId, data, Number(body.version));
  if (!result.ok) {
    if (result.reason === "conflict") {
      return NextResponse.json({ error: "version conflict", task: result.task }, { status: 409 });
    }
    return NextResponse.json({ error: "task not found" }, { status: 403 });
  }
  return NextResponse.json(result.task);
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await sessionUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const deleted = await deleteTaskOwned(id, userId);
  if (!deleted) return NextResponse.json({ error: "task not found" }, { status: 403 });
  return new NextResponse(null, { status: 204 });
}
