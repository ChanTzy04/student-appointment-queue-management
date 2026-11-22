# Project Brief: Student Appointment and Queue Management System

## 1. The problem

Students often need to contact or visit different university offices to ask about services, schedules, and requirements. It can also be hard to know if an appointment request was accepted or when a queue number will be called. Staff need a clear way to review requests and keep their status up to date.

This project is meant to make those steps easier by keeping service information, appointment requests, and queue details in one system.

## 2. Who will use the system?

| User | What they need to do |
|---|---|
| Student | Find an office or service, choose an open time, send an appointment request, and check its status and queue number. |
| Office staff | Review requests, confirm or cancel appointments, assign queue numbers, and update service progress. |
| Administrator | Manage staff accounts, offices, services, schedules, and system records. |

## 3. The database

The database is named `parsu_appointment_queue` and has seven tables:

- `students` stores student names, contact details, and program information.
- `staff` stores staff and administrator information.
- `offices` stores the university offices that provide services.
- `services` stores the services offered by each office.
- `schedules` stores appointment dates, times, and the number of available spots.
- `appointments` stores each student's request, purpose, schedule, and status.
- `queue_entries` stores queue numbers and when service starts or finishes.

## 4. Main features

The system should let students and staff:

1. Browse offices and services to find the help they need.
2. Check open schedules and see how many spots are left.
3. Send an appointment request with a purpose and a selected time.
4. Track the request status and its queue number.
5. Let staff review requests and update their status.
6. Let an administrator manage offices, services, and schedules.

## 5. Extra features for later

These features could be added in a future version:

1. Send an email or in-app message when an appointment changes.
2. Show an estimated wait time and let staff call the next person.
3. Create an appointment slip that students can download, with a QR code.

## 6. Applications I looked at

- **Google Calendar** gives a clear example of choosing a time and seeing appointment details.
- **Qminder** shows queue status and who is being served.
