# Module Responsibilities Matrix

Every team owns frontend, backend/API, and database responsibilities strictly within its assigned module. Do not duplicate data or functionality owned by another team.

---

## TEAM A — Dashboard & Navigation Management

- **Frontend:** Administrator dashboard, teacher dashboard, student dashboard, shared navigation, sidebar and header, role-based summary cards, recent activity, upcoming assessments, dashboard charts.
- **Backend / API:** Dashboard summary APIs, statistics APIs, recent activity retrieval, upcoming assessment retrieval, role-aware aggregation from relevant modules.
- **Database:** Use activity records (`ActivityRecord`); reference existing users, assessments, and results; never duplicate entities owned by other modules.

## TEAM B — Authentication & Authorization Management

- **Frontend:** Login screen, logout functionality, authentication states, access-denied screens, protected navigation, registration or password recovery only if enabled by the project.
- **Backend / API:** Keycloak OpenID Connect integration, JWT token validation, session handling, Role-Based Access Control (`ADMIN`, `TEACHER`, `STUDENT`), authorization guards for protected APIs.
- **Database:** Use Keycloak for identity and password management; store application-specific user references and role mappings (`RoleMapping`) in PostgreSQL when required; never store duplicate passwords.

## TEAM C — User & Profile Management

- **Frontend:** Student, teacher, and administrator profile screens; profile editing; user listing; user details; search and filtering; account-status views.
- **Backend / API:** Profile creation, retrieval, and updating; user listing and searching; validation; account-status management; role association.
- **Database:** Application user profiles (`UserProfile`), student and teacher details (`StudentProfile`, `TeacherProfile`), department and course associations, account status.

## TEAM D — Question Bank Management

- **Frontend:** Question listing, preview, create, edit, delete, MCQ options, categories, difficulty levels, marks, search and filtering.
- **Backend / API:** Question CRUD APIs, retrieval, option management, categorization, difficulty validation, marks validation, search functionality.
- **Database:** Questions (`Question`), answer options (`AnswerOption`), categories (`QuestionCategory`), difficulty levels, marks, correct-answer references; protect correct answers from unauthorized access.

## TEAM E — Assessment Creation & Configuration

- **Frontend:** Assessment dashboard, create/edit assessment forms, question selection, instructions, duration, total marks, passing marks, assessment preview.
- **Backend / API:** Assessment CRUD APIs, question association, configuration validation, assessment lifecycle and status management.
- **Database:** Assessment records (`Assessment`), selected-question associations (`AssessmentQuestion`), instructions, duration, marks, assessment status; integrate with Question Bank.

## TEAM F — Assessment Scheduling & Assignment

- **Frontend:** Calendar, scheduling screens, schedule editing, student assignment views, class assignment views, upcoming examination lists, deadline information.
- **Backend / API:** Scheduling APIs, assignment APIs, date/time validation, student eligibility checks, availability checks, schedule conflict handling.
- **Database:** Schedules (`AssessmentSchedule`), assignments (`AssessmentAssignment`), start and end times, assigned classes and students, schedule status; integrate with Assessment and User modules.

## TEAM G — Student Examination Management

- **Frontend:** Student examination listing, instructions, start flow, question display, answer selection, question navigation, countdown timer, mark for review, autosave status, answer review, examination submission.
- **Backend / API:** Retrieve assigned examinations and questions (without answer keys), start attempts, save/update answers, track attempts, autosave responses, secure submission.
- **Database:** Examination attempts (`ExaminationAttempt`), student answers (`StudentAnswer`), timestamps, submission status; never expose correct answers during an active examination.

## TEAM H — Evaluation & Grading Management

- **Frontend:** Evaluation dashboard, submission queue, answer review screens, manual grading interface, marks entry, feedback, evaluation status.
- **Backend / API:** Automatic evaluation for objective questions, manual grading support where needed, question-wise score calculation, total score calculation, feedback recording, evaluation finalization.
- **Database:** Evaluation records (`Evaluation`), question-wise marks (`QuestionEvaluation`), final scores, feedback, evaluation status; integrate with Question Bank, Assessment, and Examination modules.

## TEAM I — Results & Performance Analytics

- **Frontend:** Results listing, student scorecards, assessment history, subject-wise performance, performance charts, class performance comparisons; rankings only if approved.
- **Backend / API:** Result retrieval, result publication, performance aggregation, statistics, rankings if approved, student and class assessment history.
- **Database:** Use finalized evaluation data from Team H as the authoritative source; store result publication and history references (`ResultPublication`) where required; enforce role-based result access.

## TEAM J — Notification & Announcement Management

- **Frontend:** Notification centre, notification history, read/unread indicators, notification filters, announcements, reminders, notification preferences.
- **Backend / API:** Create and retrieve notifications, mark notifications as read, manage announcements, deliver user-specific notifications and reminders.
- **Database:** Notifications (`Notification`), announcements (`Announcement`), recipients, delivery status, read status, timestamps; integrate with scheduling, assessment, examination, and result events.
