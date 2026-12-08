"use client";

import { useEffect, useState } from "react";
import { Task } from "./types";

export default function TaskModal({
  task,
  onSave,
  onClose,
}: {
  task: Task | null;
  onSave: (payload: any) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(task?.title || "");
  const [description, setDescription] = useState(task?.description || "");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<string>(task?.priority || "medium");
  const [isCompleted, setIsCompleted] = useState<boolean>(task?.isCompleted || false);
  const [error, setError] = useState("");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  function initDue() {
    if (task?.dueDate) {
      const d = new Date(task.dueDate);
      const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
      setDueDate(local.toISOString().slice(0, 16));
    }
  }
  useEffect(initDue, []);

  function handleSave() {
    const t = title.trim();
    if (!t) {
      setError("Title is required.");
      return;
    }
    setError("");
    const due = dueDate ? new Date(dueDate).toISOString() : null;
    const payload: any = {
      title: t,
      description: description.trim() || null,
      dueDate: due,
      priority,
    };
    if (task) {
      payload.isCompleted = isCompleted;
    }
    onSave(payload);
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    border: "1px solid var(--border)",
    borderRadius: 8,
    fontSize: 14,
    fontFamily: "inherit",
    background: "#fff",
    boxSizing: "border-box",
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(17,24,39,0.5)",
        zIndex: 50, display: "flex", alignItems: "center",
        justifyContent: "center", padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--surface)", borderRadius: 14,
          width: "100%", maxWidth: 460,
          border: "1px solid var(--border)",
          boxShadow: "0 10px 40px rgba(0,0,0,0.18)",
          maxHeight: "90vh", overflow: "auto",
        }}
      >
        <div
          style={{
            padding: "16px 20px", borderBottom: "1px solid var(--border)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}
        >
          <h3 style={{ margin: 0, fontSize: 16 }}>{task ? "Edit task" : "New task"}</h3>
          <button
            onClick={onClose}
            style={{
              width: 30, height: 30, borderRadius: 8,
              border: "none", background: "transparent", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "var(--muted)", fontFamily: "inherit",
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ padding: 20 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 600, margin: "0 0 6px", color: "#374151" }}>
            Title <span style={{ color: "var(--danger)" }}>*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs to be done?"
            style={{ ...inputStyle, borderColor: error ? "var(--danger)" : "var(--border)" }}
          />
          {error && (
            <div style={{ color: "var(--danger)", fontSize: 12, marginTop: 5 }}>{error}</div>
          )}

          <label style={{ display: "block", fontSize: 13, fontWeight: 600, margin: "14px 0 6px", color: "#374151" }}>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional details"
            style={{ ...inputStyle, resize: "vertical", minHeight: 60 }}
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, margin: "0 0 6px", color: "#374151" }}>Due date</label>
              <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                style={inputStyle}
              />
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 5 }}>Stored as UTC internally.</div>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, margin: "0 0 6px", color: "#374151" }}>Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                style={inputStyle}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          {task && (
            <div style={{ marginTop: 16 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, margin: 0, fontSize: 13, fontWeight: 600, color: "#374151" }}>
                <input
                  type="checkbox"
                  checked={isCompleted}
                  onChange={(e) => setIsCompleted(e.target.checked)}
                  style={{ width: 16, height: 16 }}
                />
                Mark as completed
              </label>
            </div>
          )}
        </div>

        <div
          style={{
            padding: "14px 20px", borderTop: "1px solid var(--border)",
            display: "flex", justifyContent: "flex-end", gap: 10,
          }}
        >
          <button
            onClick={onClose}
            style={{
              background: "transparent", color: "var(--text)",
              border: "1px solid var(--border)", borderRadius: 8,
              padding: "11px 18px", fontSize: 14, fontWeight: 600,
              cursor: "pointer", fontFamily: "inherit",
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            style={{
              background: "var(--accent)", color: "#fff", border: "none",
              borderRadius: 8, padding: "11px 18px", fontSize: 14,
              fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
            }}
          >
            Save task
          </button>
        </div>
      </div>
    </div>
  );
}
