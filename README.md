# Student Appointment and Queue Management System

## About the project

This is our Week 16 version of the student appointment project. Students can browse services and send appointment requests. Staff can review requests, confirm appointments, and assign queue numbers. The app uses React for the pages, Express for the API, and MySQL to store the information.

The main table is `appointments`. It connects to students, services, offices, schedules, and queue entries so the app can show useful names and appointment details instead of only database IDs.

## What the project can do

- Show appointment records with student, service, office, schedule, and queue details.
- Create appointment requests and save them with a pending status.
- Check that a selected service and schedule exist and that the schedule has room.
- Let staff confirm a pending request and assign its next queue number.
- Update or cancel an appointment.
- Delete an appointment if it does not have queue history. If it has queue history, cancel it to keep the record.
- Show loading, error, and empty states, and let users search the appointment list.

The student and staff pages in `Prototype` are previews. Student request links open the live React booking form, but most other text and example details in those pages are static.

## Tools needed

- Node.js 22 or newer and npm
- MySQL 8 or another compatible MySQL server
- MySQL Workbench or phpMyAdmin to run the SQL files

## Set up the database

Run these files in MySQL Workbench or phpMyAdmin, in this order:

1. `database/schema.sql`
2. `database/seed.sql`
3. `database/booking_slots.sql`

The last file adds an upcoming booking slot for each active service. It is safe to run again on the same date.

## Start the backend

Open a terminal in the project folder. The first time, copy the example settings file. If you already have `server/.env`, keep it and check that its MySQL settings are correct.

```powershell
cd server
# Run this only if server/.env does not already exist.
Copy-Item .env.example .env
npm install
npm run dev
```

The API runs at `http://localhost:3000`. Update `server/.env` with your local MySQL settings if needed. Do not share or commit that file; it contains local connection details.

## Start the React app

Open a second terminal in the project folder:

```powershell
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. The app uses `http://localhost:3000/api` by default. If your API runs at a different address, set `VITE_API_URL` in `client/.env.local`.

The Express server also serves the Prototype pages at `http://localhost:3000/prototype/`. The student and staff preview pages link back to the working React app. The root `Prototype/list.html` and `Prototype/form.html`, plus the student and staff index pages, still use `Prototype/css/style.css`. The other Prototype pages have their own stylesheets in `Prototype/css/`.

## API routes

| Method | Path | What it does |
|---|---|---|
| GET | `/api/health` | Checks whether the API is running (200). |
| POST | `/api/identities` | Looks up a student or staff ID (200, 400, or 404). Passwords are not checked. |
| GET | `/api/students` | Gets the student choices used by the booking form (200). |
| GET | `/api/services` | Gets the active services and offices (200). |
| GET | `/api/schedules?service_id=1` | Gets future open times and the number of spots left (200 or 400). |
| GET | `/api/appointments` | Gets appointment records and related queue details (200). |
| GET | `/api/appointments/:id` | Gets one appointment (200, 400 for a bad ID, or 404 if it is missing). |
| POST | `/api/appointments` | Saves a new request as pending (201, 400 for invalid information, or 409 if the schedule is unavailable). |
| POST | `/api/appointments/:id/confirm` | Confirms a pending appointment and assigns a queue number (200, 400, 404, or 409). |
| PUT | `/api/appointments/:id` | Updates or cancels an appointment (200, 400, or 404). Confirmation uses the separate staff route. |
| DELETE | `/api/appointments/:id` | Deletes an appointment without queue history (204, 400, 404, or 409 if queue history exists). |
| GET | `/api/queue-entries` | Gets queue records with appointment and student details (200). |

When someone submits a request, the API checks the student, service, schedule, and purpose. It uses a database transaction to check the schedule capacity and save the request as pending. When staff confirms a request, the API assigns the next queue number for that schedule and records which staff member reviewed it.

The API uses SQL placeholders for values from requests. Appointment IDs, purpose length, status, and database references are checked before the record is saved. The schedule must belong to the selected service.

## Login and sample records

The sign-in page looks up a seeded student or staff ID, but it does not check passwords. The API also does not have account permissions yet, and the booking form can access the seeded student list. This version is for local class work only; do not enter real private, student, or medical information.

## Test the project

Run the server tests:

```powershell
cd server
npm test
```

Build the React app:

```powershell
cd client
npm run build
```

For the Week 16 submission, take these Thunder Client screenshots:

1. `GET /api/appointments` showing the appointment list.
2. `POST /api/appointments` with valid details, showing **201**.
3. `POST /api/appointments` with invalid details (for example, an empty purpose), showing **400**.
4. `DELETE /api/appointments/:id` for the pending appointment created in step 2, showing **204**.

Use an open schedule ID from `GET /api/schedules?service_id=1` when creating the appointment. The DELETE screenshot must use a record with no queue history; records with queue history are protected and return **409** instead. You can also include a screenshot of the React page showing data and an error or empty state.

## Reflection

### What happens between clicking Delete and the row disappearing?

When I click Delete, the page asks me to confirm first. If I confirm, React sends a DELETE request to the API. The API checks whether the appointment has queue history; if it does not, it deletes the record and responds with 204, then React removes the row from the table. If the appointment has queue history, it must be cancelled instead so the record is kept.

### What was your hardest bug, and how did you find it?

The hardest bug for me was the booking form showing “Could not load students.” I asked AI to help me trace the request from React to the API and database. I found that MySQL could not connect because my local `server/.env` file was missing, so I used `.env.example`, added my local settings, and restarted the API. I checked that `/api/students` returned the seeded records, and I changed the queue-history action to Cancel so those appointments would not be deleted.
