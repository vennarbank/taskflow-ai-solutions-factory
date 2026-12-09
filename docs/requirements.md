<!-- Generated via Fallback AI (agnes-3.0-flash) -->
### Database Schema (PostgreSQL + Prisma)

#### 1. Table: `users`
Stores authenticated user accounts. Required for Auth.js database adapter and task ownership enforcement.

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | User identifier |
| `email` | `text` | `NOT NULL`, `UNIQUE` | Login identifier |
| `password_hash` | `text` | `NOT NULL` | Encrypted password |
| `created_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Record creation time |
| `updated_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Record update time |
| `timezone` | `text` | `NULL` | IANA timezone identifier (e.g., "America/New_York") for "Today" filter accuracy. Falls back to UTC if null. |

#### 2. Table: `tasks`
Stores task items. Ownership is enforced via `user_id`.

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Task identifier |
| `user_id` | `uuid` | `NOT NULL`, `FK -> users.id`, `ON DELETE CASCADE` | Ownership link |
| `title` | `text` | `NOT NULL` | Task description |
| `description` | `text` | `NULL` | Optional long-form details |
| `due_date` | `timestamp` | `NULL` | When the task is due. Null implies no due date. |
| `priority` | `varchar(10)` | `NOT NULL`, `CHECK (priority IN ('low', 'medium', 'high'))`, `DEFAULT 'medium'` | Enum-like constraint. Using `varchar` with `CHECK` is more portable and easier to alter in Prisma than native Postgres ENUMs. |
| `is_completed` | `boolean` | `NOT NULL`, `DEFAULT false` | Status flag. Used for "Completed" filter. |
| `completed_at` | `timestamptz` | `NULL` | Timestamp of completion, if applicable. |
| `created_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Record creation time |
| `updated_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Record update time |
| `version` | `integer` | `NOT NULL`, `DEFAULT 1` | Optimistic locking column to mitigate race conditions. |
| `metadata` | `jsonb` | `NULL` | Extensible storage for future features (tags, subtasks) without schema changes. |

**Indexes:**
*   `idx_tasks_user_id` on `(user_id)`
*   `idx_tasks_user_due_date` on `(user_id, due_date)` for efficient filtering
*   `idx_tasks_user_completed` on `(user_id, is_completed)`

### API Routes

All routes are protected by the Auth.js middleware. The `userId` is derived from the session, never from the request body or URL params, to prevent IDOR vulnerabilities.

#### 1. Task Filtering/Listing
**Method:** `GET`
**Path:** `/api/tasks`
**Query Parameters:**
*   `filter`: `enum(today, upcoming, completed)` - Determines the server-side logic.
    *   `today`: `is_completed = false AND due_date::date = current_date AT TIME ZONE user.timezone`
    *   `upcoming`: `is_completed = false AND due_date > current_date AT TIME ZONE user.timezone`
    *   `completed`: `is_completed = true`
*   `page`: `integer` (optional, default 1)
*   `limit`: `integer` (optional, default 50)

**Response Shape:**
```json
{
  "tasks": [
    {
      "id": "uuid",
      "title": "string",
      "description": "string | null",
      "dueDate": "ISO8601 string | null",
      "priority": "low | medium | high",
      "isCompleted": "boolean",
      "completedAt": "ISO8601 string | null",
      "version": 1
    }
  ],
  "total": 10,
  "page": 1
}
```

#### 2. Create Task
**Method:** `POST`
**Path:** `/api/tasks`
**Request Body:**
```json
{
  "title": "string (required)",
  "description": "string (optional)",
  "dueDate": "ISO8601 string (optional)",
  "priority": "low | medium | high (optional, defaults to medium)"
}
```
**Response Shape:**
```json
{
  "id": "uuid",
  "title": "string",
  "description": "string",
  "dueDate": "ISO8601 string",
  "priority": "medium",
  "isCompleted": false,
  "createdAt": "ISO8601 string"
}
```

#### 3. Update Task
**Method:** `PATCH`
**Path:** `/api/tasks/{taskId}`
**Request Body:**
```json
{
  "title": "string (optional)",
  "description": "string (optional)",
  "dueDate": "ISO8601 string (optional)",
  "priority": "low | medium | high (optional)",
  "isCompleted": "boolean (optional)",
  "version": 1 (required for optimistic locking)
}
```
**Response Shape:**
Returns the updated task object. If a version conflict occurs, returns `409 Conflict`.

#### 4. Delete Task
**Method:** `DELETE`
**Path:** `/api/tasks/{taskId}`
**Response Shape:**
`204 No Content` on success.

### Underspecified Areas
1.  **Pagination Strategy:** The specific pagination method (offset vs. cursor) is not defined in the requirements. Offset is assumed for simplicity given the "Today/Upcoming" small dataset nature, but cursor would be more robust for large datasets.
2.  **Session Expiry:** Specific session timeout durations for Auth.js are not specified.
3.  **Rate Limiting:** No specific limits on API calls are defined.

```design-envelope
{"tables": [{"name": "users", "columns": ["id uuid pk", "email text unique not null", "password_hash text not null", "created_at timestamptz default now()", "updated_at timestamptz default now()", "timezone text null"]}, {"name": "tasks", "columns": ["id uuid pk", "user_id uuid fk -> users.id", "title text not null", "description text null", "due_date timestamp null", "priority varchar(10) not null check (priority in ('low','medium','high'))", "is_completed boolean not null default false", "completed_at timestamptz null", "created_at timestamptz default now()", "updated_at timestamptz default now()", "version integer not null default 1", "metadata jsonb null"]}], "routes": [{"method": "GET", "path": "/api/tasks"}, {"method": "POST", "path": "/api/tasks"}, {"method": "PATCH", "path": "/api/tasks/{id}"}, {"method": "DELETE", "path": "/api/tasks/{id}"}], "acceptance_criteria": ["Users can register and login via Auth.js database adapter", "Unauthenticated requests to /api/tasks return 401", "Users can only view tasks owned by their user_id", "GET /api/tasks?filter=today returns incomplete tasks with due_date matching the user's local timezone date", "GET /api/tasks?filter=completed returns tasks where is_completed is true", "POST /api/tasks validates that title is present and priority is one of low/medium/high", "PATCH /api/tasks/{id} enforces ownership; returns 403 if user_id does not match session", "PATCH /api/tasks/{id} returns 409 if the provided version does not match the database version", "Deleting a task removes the record from the database", "Task due dates are stored as UTC timestamps", "The database schema includes an index on tasks(user_id, due_date)"]}
```

## Goal quality (advisory)
An unattended run holds at this gate while evidence or threshold is missing.
- threshold: no criterion states a pass/fail line (a number, 'all', 'zero', 'within')
- scope: nothing names what is out of scope
- stop_condition: nothing says when to stop and ask (open questions, blockers)

## 🐟 EGM Goldfish Review

EGM Goldfish Review: CHANGES REQUESTED
Blocking findings: 2, Advisory findings: 3

Blocking Issues:
- [egm-implementation-readiness] <!-- Generated via Fallback AI (agnes-3.0-flash) -->
- [egm-codebase-details] <!-- Generated via Fallback AI (agnes-3.0-flash) -->