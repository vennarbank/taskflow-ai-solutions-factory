<!-- factory:release-notes:job-f279d5b3 -->
<!-- Generated via Fallback AI (agnes-3.0-flash) -->
## [Unreleased] — Task manager app with authentication, ownership checks, and timezone-aware filters

### Added

- User registration and login via Auth.js with a database adapter; unauthenticated requests to `/api/tasks` return `401`
- Task listing scoped to the current user; users can only view tasks they own
- `GET /api/tasks?filter=today` returns incomplete tasks whose due date falls on the user's local-timezone "today"
- `GET /api/tasks?filter=completed` returns tasks where `is_completed` is true
- `POST /api/tasks` requires a non-empty `title` and validates `priority` against `low`, `medium`, or `high`
- `PATCH /api/tasks/{id}` enforces ownership (returns `403` if the task's `user_id` does not match the session user) and returns `409` when the supplied `version` does not match the stored version
- `DELETE /api/tasks/{id}` removes the task record from the database
- Task due dates are stored as UTC timestamps in the database schema
- Composite index on `tasks(user_id, due_date)` in the database schema

