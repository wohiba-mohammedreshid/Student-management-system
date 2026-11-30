# Student Management System

A React demo for managing a small set of student records.

## Features

- Browse and search student records.
- Move through pages and choose how many records to show.
- Add, edit, and delete records.
- Manage teacher records by adding, editing, or deleting demo teachers.
- Assign each student to one section and assign each teacher to one or more sections. Teacher attendance and result-entry rosters follow those assignments.
- Record daily attendance as present, absent, late, or excused.
- Enter student course results from the Teacher Dashboard; the app calculates the letter grade.
- View Admin, Student, and Teacher dashboards with school-wide counts, a selected student profile, and daily attendance follow-up.
- View a selected student’s profile, courses, attendance, and results; enroll in available courses. Courses not taken show `N/A`.
- Open Analytics from the main navigation. It is currently a placeholder.

## Run locally

Open a terminal in this folder and run:

```sh
npm install
npm start
```

Then open [http://localhost:3000](http://localhost:3000).

## Demo data and limits

The app uses sample records and saves student changes and daily attendance in this browser's local storage. Changes remain after refresh in the same browser profile, but they are not shared with other users or devices. Clear this site's local storage to restore the starter records and remove saved attendance.

The three dashboards are demo views available from the navigation. They do not represent signed-in roles: the app does not have accounts or access controls, and the Student Dashboard lets you select a sample student profile. Teachers can enter a score from 0 to 100 for a student's enrolled course. The grade scale is A+ (90–100), A (85–<90), A− (80–<85), B+ (75–<80), B (70–<75), B− (65–<70), C+ (60–<65), C (55–<60), C− (50–<55), D (40–<50), and F (below 40). These are demo records saved in this browser.

Teacher and student management are demo tools available in the navigation. They save to this browser's local storage and are not restricted to a signed-in administrator.

The sample sections are Section A, Section B, and Section C. Older demo student records without a section are assigned across these sections when loaded; edit a student to change the assignment. Teachers can be assigned to multiple sections, and result entry is limited to the selected teacher’s assigned sections.

This is a front-end demo. It does not connect to a server or provide accounts, authentication, or shared storage. Use sample information only.

## Other commands

```sh
npm test
npm run build
```
