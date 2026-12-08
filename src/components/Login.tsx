"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in your email and password.");
      return;
    }
    setError("");
    setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      setError("Invalid email or password.");
      return;
    }
    router.push("/");
    router.refresh();
  }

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
          <h2 style={{ margin: "0 0 4px", fontSize: 22 }}>Sign in</h2>
          <p style={{ margin: "0 0 20px", color: "var(--muted)", fontSize: 14 }}>
            Access your personal task list
          </p>

          <label style={{ display: "block", fontSize: 13, fontWeight: 600, margin: "14px 0 6px", color: "#374151" }}>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={{
              width: "100%",
              padding: "10px 12px",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 14,
              fontFamily: "inherit",
              background: "#fff",
              boxSizing: "border-box",
            }}
          />

          <label style={{ display: "block", fontSize: 13, fontWeight: 600, margin: "14px 0 6px", color: "#374151" }}>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            style={{
              width: "100%",
              padding: "10px 12px",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 14,
              fontFamily: "inherit",
              background: "#fff",
              boxSizing: "border-box",
            }}
          />

          {error && (
            <div style={{ color: "var(--danger)", fontSize: 12, marginTop: 8 }}>{error}</div>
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
            {loading ? "Signing in…" : "Sign in"}
          </button>

          <div style={{ textAlign: "center", marginTop: 18, fontSize: 14, color: "var(--muted)" }}>
            No account?{" "}
            <Link href="/register" style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 600 }}>
              Create one
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TopBar() {
  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 20,
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
        padding: "12px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <h1 style={{ fontSize: 16, margin: 0, fontWeight: 700 }}>Task&nbsp;Manager</h1>
    </div>
  );
}
