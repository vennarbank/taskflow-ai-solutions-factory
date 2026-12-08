# Task Manager

A personal task manager built with Next.js 15, TypeScript, Tailwind CSS, and Auth.js (NextAuth v4) with a PostgreSQL backend.

## Features

- **Auth.js database adapter** — user accounts stored in the `users` table; credentials sign-in via `bcryptjs`.
- **Timezone-aware "Today" filter** — each user's `timezone` (IANA) drives the date boundary for "today", falling back to UTC.
- **Optimistic locking** — every task carries a `version`; stale PATCH requests return `409 Conflict`.
- **Ownership enforcement** — task `user_id` is derived from the session, never the request body or URL (prevents IDOR).
- **Priority enum** — `low` / `medium` / `high`, validated on create and update.

## API

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/api/tasks` | List own tasks. Query: `filter=today\|upcoming\|completed`, `page`, `limit`. |
| `POST` | `/api/tasks` | Create a task. Body: `title` (required), `description`, `dueDate`, `priority`. |
| `PATCH` | `/api/tasks/:id` | Update. Body must include `version` for optimistic locking. `403` if not owner, `409` on version conflict. |
| `DELETE` | `/api/tasks/:id` | Delete. `204` on success, `403` if not owner. |

All routes are protected by Auth.js; unauthenticated requests to `/api/tasks` return `401`.

## Setup

1. `npm install`
2. Create a PostgreSQL database and set `DATABASE_URL` in the environment.
3. Run `npm run dev` and open `http://localhost:3000`.
4. Register at `/register`, then sign in at `/login`.

### Environment variables

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Auth.js secret (auto-generated in dev) |
| `NEXTAUTH_URL` | Base URL for Auth.js callbacks |

## Testing

`npm test` runs Jest tests that exercise the domain layer against an in-memory Postgres (`pg-mem`), covering the acceptance criteria: ownership, version conflicts, timezone-aware filtering, and the schema index on `tasks(user_id, due_date)`.
