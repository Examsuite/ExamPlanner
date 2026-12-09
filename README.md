# ExamSuite — School Exam Management System

A fully offline-capable, single-file exam management suite for schools.  
No server, no database — everything runs in the browser and saves to `localStorage`.

## Tools included

| Tool | URL path | Description |
|---|---|---|
| Admin Dashboard | `/` | User management, project save/load |
| Exam Routine | `/routine` | Build and print exam schedule (T/G columns) |
| Students & Sections | `/students` | Manage classes, sections, roll numbers |
| Rooms & Blocks | `/rooms` | Configure exam rooms and building blocks |
| Seating Plan | `/seating` | Auto-generate mixed-class seating plan |
| Attendance Sheets | `/attendance` | Print room registers with absent marking |
| Invigilator Duties | `/invig` | Assign and print room duty lists |
| Copy Distribution | `/copies` | Record and print answer-copy distribution forms |
| Question Tracker | `/questions` | Upload and track question paper submissions |

## Default login

| Username | Password |
|---|---|
| `Devkota_919` | `10v3N3pa1` |

> Change this after first login via **Admin Dashboard → User accounts → Edit**.

## Hosting

Hosted on **Vercel** as a static site — no build step required.

## Local use

Just open `index.html` in any modern browser. No installation needed.

## Data

All data lives in the browser's `localStorage`.  
Use **💾 Save project** (top bar) to export a backup JSON file.  
Use **📂 Load / New exam** to restore or start a new exam from a previous backup.

---

© Devkota Sir · ExamSuite
