# TEAM J — Notification & Announcement Management

## 1. Team Name

**TEAM J — Notification & Announcement Management**

## 2. Member Names

- Sandiya P
- Sanjana P

## 3. Module Objective

Deliver timely, user-specific notifications, reminders, and platform announcements driven by agreed events from scheduling, assessment, examination, and result modules.

## 4. Frontend Tasks

- Notification centre.
- Notification history.
- Read/unread indicators.
- Notification filters.
- Announcements view/management (role-scoped).
- Reminders view.
- Notification preferences.

## 5. Backend / API Tasks

- Create notifications.
- Retrieve notifications (scoped to authenticated user).
- Mark notifications as read.
- Manage announcements.
- Deliver user-specific notifications.
- Deliver reminders.

## 6. Database Tasks

- Notifications (`Notification`).
- Announcements (`Announcement`).
- Recipients.
- Delivery status.
- Read status.
- Timestamps.
- Integrate with scheduling (Team F), assessment (Team E), examination (Team G), and result (Team I) events without duplicating their domain entities.

## 7. Required Dependencies

- **Team B:** Authentication and RBAC (`ADMIN`, `TEACHER`, `STUDENT`).
- Event contracts from **Team E**, **Team F**, **Team G**, and **Team I**.

## 8. Files and Folders Owned

- `apps/web/src/features/notifications/`
- `apps/api/src/modules/notifications/`

## 9. API Contracts to Coordinate

- Proposed example: `GET /api/v1/notifications` (finalize in `docs/API_CONTRACTS.md`).
- Document internal event/payload formats consumed from Teams E, F, G, and I so upstream teams do not depend on notification internals.

## 10. Expected Deliverables

- Notification centre, history, filters, read/unread state, announcements, reminders, and preferences UI.
- Scoped notification and announcement APIs.
- Prisma models (`Notification`, `Announcement`) with recipient and read-status indexes.

## 11. Testing Requirements

- Unit tests for read/unread transitions, recipient filtering, and announcement role restrictions.
- Security tests verifying users cannot read or mark another user's notifications and students cannot create global announcements.

## 12. Definition of Done

- No circular dependencies with upstream modules.
- No hardcoded external credentials or unconfigured email/SMS services required for CI.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.
- PR checklist completed and peer-reviewed.

## 13. Git Branch

`feature/notifications-announcements`

## 14. Integration Instructions

- Agree on event payloads early with Teams E, F, G, and I; develop against mock events until upstream modules emit them.
- Submit changes via Pull Request from `feature/notifications-announcements` into `main`.

## 15. Security Requirements (Mandatory)

- **Standard:** Follow [docs/SECURITY_STANDARDS.md](../SECURITY_STANDARDS.md).
- **Security Responsibilities:** Scope notification reads/updates strictly to the authenticated recipient (prevent IDOR); restrict announcement creation to authorized roles; never leak confidential data (answer keys, unpublished marks, peer emails) inside notification text.
- **Allowed Operations:** Read/mark-read own Notification records; authorized Announcement management; consuming agreed event payloads from Teams E, F, G, and I.
- **Prohibited Operations:** Allowing users to read or mark another user's notifications; allowing `STUDENT` to broadcast announcements; embedding unsanitized HTML/links or secrets in messages; adding unconfigured external mail/SMS credentials.
- **API Authorization:** Strict recipient ownership check on notification endpoints; `ADMIN` (or authorized `TEACHER` if approved) only on announcement writes.
- **Input Validation:** Sanitize/restrict message length, notification type, target audience, and reject unexpected payload fields.
- **Security Testing & DoD:** Tests verifying cross-user notification access returns `403` and students cannot create announcements; pass `pnpm security:check`.
