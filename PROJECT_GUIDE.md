# Student Management System

A responsive React demo for a school management workspace with administrator, teacher, and student views.

## Features

- Role-aware demo sign-in with administrator, teacher, and student views.
- Administrator pages for students, teachers, classes, courses, attendance, examinations, reports, and settings.
- Teacher dashboards, assigned classes and students, attendance, examinations, and result entry.
- Student dashboard with enrollment, attendance, and grade summaries.
- Search, filters, sorting, pagination, forms, confirmation dialogs, and toast feedback across supported pages.
- Dashboard charts, light and dark themes, responsive navigation, and reusable page components.
- Reports for student records, attendance, and academic performance. Download the current report as CSV or use the browser print dialog to save it as PDF.
- Login remembers the selected email and role when “Remember me” is checked. In this demo, that option also keeps the signed-in session in this browser until sign-out.

## Run locally

```sh
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@school.demo` | `admin123` |
| Teacher | `teacher1@example.com` | `teacher123` |
| Student | `student1@example.com` | `student123` |

These accounts are available after enabling and running the development demo seed described in `server/README.md`. They are sample credentials only.

Active seeded student profiles can sign in with their own email and `student123`; active seeded teacher profiles can sign in with their own email and `teacher123`. Inactive or graduated profiles cannot sign in until activated.

## Project structure

- `src/components/layout` — dashboard shell, navigation, and role navigation links.
- `src/components/common` — shared buttons, tables, forms, modals, badges, and loading states.
- `src/components/charts` — reusable dashboard charts.
- `src/pages/admin`, `src/pages/teacher`, `src/pages/student`, and `src/pages/auth` — role-specific screens.
- `src/routes` — React Router setup and demo role routing.
- `src/api` and `src/data` — browser storage helpers and sample data.

## Backend setup

The Express backend uses Firebase Admin SDK and Cloud Firestore. To connect it, follow `server/README.md`: configure the project ID and a service-account credential outside the repository, seed the school and administrator, then run the server. Copy the root `.env.example` to `.env` to configure the frontend API URL and school slug.

Authentication and student records use the Firestore backend. Teacher, class, course, attendance, examination, results, reports, and settings data still use this browser's local storage and have not yet been connected to backend routes. Existing local records are not automatically migrated. Use sample information only while that work is in progress.

```sh
npm run build
```
