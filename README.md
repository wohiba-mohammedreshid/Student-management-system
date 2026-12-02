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

Active teacher demo accounts use `teacher123`; active student accounts use `student123`.

## Project structure

- `src/components/layout` — dashboard shell, navigation, and role navigation links.
- `src/components/common` — shared buttons, tables, forms, modals, badges, and loading states.
- `src/components/charts` — reusable dashboard charts.
- `src/pages/admin`, `src/pages/teacher`, `src/pages/student`, and `src/pages/auth` — role-specific screens.
- `src/routes` — React Router setup and demo role routing.
- `src/api` and `src/data` — browser storage helpers and sample data.

## Demo limits

The current frontend is still a demo: it stores records and sign-in state in this browser and is not yet connected to the backend in `server/`. The backend currently includes PostgreSQL schema, sign-in sessions, and student endpoints; teacher, class, course, attendance, exam, result, report, and settings endpoints plus frontend integration are still to come. Use sample information only.

```sh
npm run build
```
