# StudyFlow

StudyFlow is a student-focused planner built with React, TypeScript, Vite, and Tailwind CSS. Its task board takes inspiration from common issue-tracking workflows without using Jira branding or assets.

## Run locally

1. Install Node.js 20.19+ or 22.12+.
2. In this folder, run `npm install`.
3. Run `npm run dev` and open the local URL printed by Vite.
4. Run `npm test` for the focused planner data tests, or `npm run build` for a production build.

## Features

- Dashboard metrics, daily sessions, upcoming deadlines, subject progress, and a Pomodoro timer.
- A searchable, filterable board with drag-and-drop status changes and a list view.
- Task editing, descriptions, notes, subtasks, study-time tracking, and confirmation before deleting.
- Month and week calendar views for task deadlines and study sessions.
- Subject management, theme preference, focus/break duration settings, and demo reset.
- A notes library for uploading, opening, downloading, and removing PDF, Word, text, Markdown, and image files.
- Local sign-in and account creation with separate planner data per account.
- Local-first persistence using browser `localStorage` and `IndexedDB`; demo data loads on first launch.

## Data and limitations

All accounts and planner data stay in this browser on this device. Notes are stored in IndexedDB and separated by local account. Passwords are stored as salted PBKDF2 hashes; there is no server, account recovery, cloud sync, or external notification service. Clearing this browser's site data will remove local accounts, planners, and notes. Deleting a subject also deletes its related tasks and study sessions, after confirmation. The Pomodoro timer runs only while this page is open.
