# Firestore backend

The Express backend uses Firebase Admin SDK and Cloud Firestore. The browser calls the backend for sign-in and student records; it does not receive Firestore admin credentials. Other feature adapters are still local browser storage until their matching server routes are implemented.

## Requirements

- Node.js 22 or newer.
- A Firebase project with Cloud Firestore enabled.
- A service account credential available to the server. Keep its JSON key outside this repository. Do not commit or share it.

## Local setup

1. Copy `.env.example` to `.env` in this folder.
2. Set `FIREBASE_PROJECT_ID` to the project ID and `GOOGLE_APPLICATION_CREDENTIALS` to the full path of the service-account JSON file. The key should be in a private folder outside the repository.
3. Set `SEED_SCHOOL_NAME`, `SEED_SCHOOL_SLUG`, `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and a unique `SEED_ADMIN_PASSWORD` with at least 12 characters. Set the same school slug in the frontend `.env` as `REACT_APP_SCHOOL_SLUG`.
4. From this folder, run `npm install`, then `npm run firestore:seed` to create the school and administrator.
5. Run `npm run dev`. Check `http://localhost:4000/health`; it should return `{ "status": "ok", "database": "firestore" }`.
6. In the project root, copy `.env.example` to `.env`, then run `npm start` to launch the frontend.

Keep `FRONTEND_ORIGINS` aligned with the frontend's actual origin. The backend allows both `localhost` and `127.0.0.1` for each configured local frontend origin, and the frontend matches its API hostname to the page hostname so session cookies work. Create React App uses port 3001 when port 3000 is already occupied.

In-app notifications are stored in Firestore and generated for attendance changes, new/updated results, and administrator announcements. To send email notifications, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` in the server `.env`, then enable email notifications in each user's settings. Keep SMTP credentials private and restart the backend after changing them.

To load the sample portal records and demo sign-ins, set `SEED_DEMO_DATA=true` before running the seed command. This creates the documented demo accounts and sample records. Use that option only in a development project with sample data.

## Implemented routes

- `GET /health` checks Firestore access.
- `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, and `POST /api/v1/auth/logout` use an opaque HttpOnly cookie. Only the SHA-256 token hash is stored in Firestore.
- `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id`, and `PATCH /api/v1/notifications/read-all` provide the signed-in user's notification inbox. `GET /api/v1/announcements` lists announcements; administrators can publish with `POST /api/v1/announcements`.
- `GET /api/v1/students?page&limit&search` returns paginated records. Admins can see the school roster, teachers see students in their assigned sections, and students can read only their own profile.
- Administrator-created students and teachers receive a matching login account. Set an initial password of at least 12 characters in each create form; only a password hash is stored. Editing a profile updates its account email and active status. An optional password in the edit form can reset an existing account or provision login for a legacy profile. Deleting the profile removes its account.
- `POST`, `PATCH /:id`, and `DELETE /:id` under `/api/v1/students` are administrator-only. Teacher records use the administrator-only `/api/v1/records/teachers` routes.

Firestore stores school-owned data under `schools/{schoolSlug}/{collection}`. Sessions are stored separately in `sessions` and contain a school ID and user ID. Requests use the school and role from the validated session, never values supplied by the browser.

## Current migration limits

Only authentication and student records are connected to Firestore. Teacher, class, course, attendance, examination, results, reports, and settings screens still use browser storage. Existing browser records are not automatically copied. The old `db/schema.sql` file is a PostgreSQL reference only; the Firestore backend does not use it.

Demo credentials and sample records are for local development only. Do not seed them into a production project or enter real student information until access controls and the remaining API routes are complete.
