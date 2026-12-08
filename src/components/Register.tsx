"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TopBar } from "./Login";

const TIMEZONES = [
  "", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "Europe/London", "Europe/Berlin", "Asia/Tokyo", "Asia/Kolkata", "Australia/Sydney", "UTC",
];

export default function Register() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [timezone, setTimezone] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setError("Please complete all required fields.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, timezone: timezone || undefined }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Registration failed");
        return;
      }
      setSuccess(true);
      router.push("/");
      router.refresh();
    } catch {
      setError("Registration failed. Please try again.");
    }
    setLoading(false);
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
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <TopBar />
      <div style={{ flex: 1, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: 20 }}>
        <div
          style={{
            background: "#fff",
            border: "1px solid var(--border)",
            borderRadius: 10,
            padding: 28,
            maxWidth: 380,
            width: "100%",
            boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
          }}
        >
          <h2 style={{ margin: "0 0 4px", fontSize: 22 }}>Create account</h2>
          <p style={{ margin: "0 0 20px", color: "var(--muted)", fontSize: 14 }}>
            Register to start organizing tasks
          </p>

          <label style={{ display: "block", fontSize: 13, fontWeight: 600, margin: "14px 0 6px", color: "#374151" }}>Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Doe" style={inputStyle} />

          <label style={{ display: "block", fontSize: 13, fontWeight: 600, margin: "14px 0 6px", color: "#374151" }}>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" style={inputStyle} />

          <label style={{ display: "block", fontSize: 13, fontWeight: 600, margin: "14px 0 6px", color: "#374151" }}>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" style={inputStyle} />

          <label style={{ display: "block", fontSize: 13, fontWeight: 600, margin: "14px 0 6px", color: "#374151" }}>Timezone</label>
          <select value={timezone} onChange={(e) => setTimezone(e.target.value)} style={inputStyle}>
            <option value="">Auto-detect</option>
            {TIMEZONES.filter((t) => t).map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 5 }}>
            Used so "Today" reflects your local date. Falls back to UTC if unset.
          </div>

          {error && (
            <div style={{ color: "var(--danger)", fontSize: 12, marginTop: 8 }}>{error}</div>
          )}
          {success && (
            <div style={{ color: "var(--success)", fontSize: 12, marginTop: 8 }}>Account created!</div>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              width: "100%",
              marginTop: 18,
              padding: "11px 18px",
              background: "var(--accent)",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "inherit",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "Creating…" : "Create account"}
          </button>

          <div style={{ textAlign: "center", marginTop: 18, fontSize: 14, color: "var(--muted)" }}>
            Already registered?{" "}
            <Link href="/login" style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 600 }}>
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
