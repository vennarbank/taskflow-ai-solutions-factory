"use client";

import { Task, FilterType } from "./types";

function CalIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" style={{ verticalAlign: "middle" }}>
      <rect x="2" y="3" width="10" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <line x1="2" y1="6" x2="12" y2="6" stroke="currentColor" strokeWidth="1.3" />
      <line x1="5" y1="1.5" x2="5" y2="4.5" stroke="currentColor" strokeWidth="1.3" />
      <line x1="9" y1="1.5" x2="9" y2="4.5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14">
      <path
        d="M8.5 3.5l2 2L6 10l-2.5.5L4 8l4.5-4.5zM9.5 2.5l2 2"
        fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14">
      <path
        d="M2 4h10M5 4V2.5h4V4M3.5 4l.7 7h5.6l.7-7"
        fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12">
      <path d="M2 6l3 3 5-6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function dueLabel(t: Task): { txt: string; cls: string } {
  if (!t.dueDate) return { txt: "No due date", cls: "" };
  const d = new Date(t.dueDate);
  const now = new Date();
  const t0 = new Date(now); t0.setHours(0, 0, 0, 0);
  const t1 = new Date(t0.getTime() + 86400000);
  const txt =
    d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) +
    " · " +
    d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  let cls = "";
  if (!t.isCompleted) {
    if (d.getTime() < t0.getTime()) cls = "overdue";
    else if (d.getTime() < t1.getTime()) cls = "today";
  }
  return { txt, cls };
}

const PRIORITY_COLORS: Record<string, string> = {
  low: "#6b7280",
  medium: "#d97706",
  high: "#dc2626",
};

export default function TaskList({
  tasks,
  filter,
  loading,
  onToggle,
  onEdit,
  onDelete,
}: {
  tasks: Task[];
  filter: FilterType;
  loading: boolean;
  onToggle: (t: Task) => void;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
}) {
  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 44, color: "var(--muted)" }}>Loading…</div>
    );
  }

  if (tasks.length === 0) {
    const label =
      filter === "today"
        ? "Nothing due today"
        : filter === "upcoming"
        ? "No upcoming tasks"
        : "No completed tasks yet";
    return (
      <div
        style={{
          textAlign: "center", padding: 44,
          color: "var(--muted)",
          border: "1px dashed var(--border)",
          borderRadius: 10, background: "var(--surface)",
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text)", marginBottom: 4 }}>{label}</div>
        <div>Add one with "+ New task".</div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {tasks.map((t) => {
        const dl = dueLabel(t);
        return (
          <div
            key={t.id}
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              padding: "14px 16px",
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
              opacity: t.isCompleted ? 0.75 : 1,
            }}
          >
            <button
              onClick={() => onToggle(t)}
              style={{
                flexShrink: 0, width: 22, height: 22, borderRadius: "50%",
                border: t.isCompleted ? "2px solid var(--success)" : "2px solid var(--border)",
                background: t.isCompleted ? "var(--success)" : "transparent",
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                padding: 0, marginTop: 1,
              }}
            >
              {t.isCompleted && <CheckIcon />}
            </button>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 600, fontSize: 15,
                  textDecoration: t.isCompleted ? "line-through" : "none",
                  color: t.isCompleted ? "var(--muted)" : "var(--text)",
                }}
              >
                {t.title}
              </div>
              {t.description && (
                <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 3 }}>{t.description}</div>
              )}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8, alignItems: "center" }}>
                <span
                  style={{
                    fontSize: 11, fontWeight: 700, padding: "3px 9px",
                    borderRadius: 20, display: "inline-flex", alignItems: "center", gap: 4,
                    color: PRIORITY_COLORS[t.priority] || "var(--muted)",
                    background: t.priority === "high" ? "#fef2f2" : t.priority === "medium" ? "#fffbeb" : "#f3f4f6",
                  }}
                >
                  <span
                    style={{
                      width: 7, height: 7, borderRadius: "50%",
                      background: PRIORITY_COLORS[t.priority] || "var(--muted)",
                    }}
                  />
                  {t.priority.toUpperCase()}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    color: dl.cls === "overdue" ? "var(--danger)" : dl.cls === "today" ? "var(--accent)" : "var(--muted)",
                    fontWeight: dl.cls ? 600 : 400,
                    display: "inline-flex", alignItems: "center", gap: 5,
                  }}
                >
                  <CalIcon /> {dl.txt}
                </span>
              </div>
            </div>

            <div style={{ flexShrink: 0, display: "flex", gap: 4 }}>
              <button
                onClick={() => onEdit(t)}
                title="Edit"
                style={{
                  width: 30, height: 30, borderRadius: 8,
                  border: "1px solid var(--border)", background: "#fff",
                  cursor: "pointer", display: "flex", alignItems: "center",
                  justifyContent: "center", color: "var(--muted)",
                }}
              >
                <EditIcon />
              </button>
              <button
                onClick={() => onDelete(t)}
                title="Delete"
                style={{
                  width: 30, height: 30, borderRadius: 8,
                  border: "1px solid var(--border)", background: "#fff",
                  cursor: "pointer", display: "flex", alignItems: "center",
                  justifyContent: "center", color: "var(--muted)",
                }}
                onMouseEnter={(e) => {
                  (e.target as HTMLElement).style.background = "#fef2f2";
                  (e.target as HTMLElement).style.color = "var(--danger)";
                }}
                onMouseLeave={(e) => {
                  (e.target as HTMLElement).style.background = "#fff";
                  (e.target as HTMLElement).style.color = "var(--muted)";
                }}
              >
                <TrashIcon />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
