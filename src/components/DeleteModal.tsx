"use client";

import { Task } from "./types";

export default function DeleteModal({
  task,
  onConfirm,
  onCancel,
}: {
  task: Task;
  onConfirm: () => void;
  onCancel: () => void;
}) {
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
      onClick={onCancel}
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
          width: "100%", maxWidth: 360,
          border: "1px solid var(--border)",
          boxShadow: "0 10px 40px rgba(0,0,0,0.18)",
        }}
      >
        <div
          style={{
            padding: "16px 20px", borderBottom: "1px solid var(--border)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}
        >
          <h3 style={{ margin: 0, fontSize: 16 }}>Delete task?</h3>
        </div>
        <div style={{ padding: 20 }}>
          <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>
            “<strong style={{ color: "var(--text)" }}>{task.title}</strong>” will be permanently removed. This cannot be undone.
          </p>
        </div>
        <div
          style={{
            padding: "14px 20px", borderTop: "1px solid var(--border)",
            display: "flex", justifyContent: "flex-end", gap: 10,
          }}
        >
          <button
            onClick={onCancel}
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
            onClick={onConfirm}
            style={{
              background: "var(--danger)", color: "#fff", border: "none",
              borderRadius: 8, padding: "11px 18px", fontSize: 14,
              fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
            }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
