# MediBook

A clinic appointment platform: patients book, staff confirm, doctors write the record, and every visit ends with a prescription PDF in the patient's inbox.

**Live demo:** https://medibook-frontend-eight.vercel.app/ · **Frontend repo:** https://github.com/ahmedshaban42/medibook-frontend

![MediBook home](home.png)

## What it does

A clinic runs several doctors across specialties under one name. MediBook gives each of the three people involved their own workspace:

**Patients** create an account with email confirmation, browse doctors by specialty, read reviews from patients who actually visited, and book a slot. The booking form shows the clinic's hours in the patient's own timezone while the appointment itself is stored in Cairo time. Every booking ends with an email confirmation.

**Doctors** get a dashboard for the day: how many appointments, how many confirmed, how many closed. They open a visit, mark it complete, and write the diagnosis, medication and requested tests. The record is saved and the prescription PDF is emailed to the patient.

**Admins** run the clinic: create doctor accounts (the doctor confirms the email), deactivate a doctor who is away, confirm or cancel booking requests, reopen a visit that was closed by mistake, and remove a record that was written in error.

![Find a doctor](doctors.png)

## The rules the app enforces

- Appointments are 30 minutes, on :00 and :30, between 8:00 AM and 7:30 PM Cairo time, up to 90 days ahead.
- A patient can book the same doctor once per day, and cannot hold two appointments at the same time with different doctors.
- A doctor takes at most five appointments a day, and back-to-back slots are fine while a genuine overlap is refused.
- A database unique index on `(doctor_id, dateTime)` makes a double booking impossible even when two requests race.
- Patients can cancel until the visit is completed, and can only review a doctor after a real visit.

## Built with

| Layer | Stack |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind, Arabic and English with full RTL |
| Backend | Node.js, Express, Sequelize |
| Database | MySQL (TiDB Cloud) |
| Email | Gmail API with OAuth2 |
| Files | Cloudinary for appointment attachments |
| PDF | Puppeteer renders the prescription |
| Hosting | Vercel (frontend), Railway (API), TiDB Cloud (database) |

## Screenshots

| Booking | Admin desk |
| --- | --- |
| ![Booking](booking.png) | ![Admin](admin.png) |

A doctor's page: rating, verified patient reviews and the booking panel.

![Doctor profile](doctor-profile.png)
The interface is fully bilingual; the language switch flips the whole layout:

![Arabic](arabic.png)

## Running it locally

```bash
# API
npm ci
npm run dev          # http://localhost:3000

# Frontend
npm ci
npm run dev          # http://localhost:3001
```

The API reads its configuration from `src/config/.dev.env`; see `.env.example` for the full list (`DB_*`, `GMAIL_*`, `CLOUDINARY_*`, `JWT_*`, `FRONTEND_ORIGIN`). `FRONTEND_ORIGIN` takes a comma-separated list of allowed origins.

## About this project

MediBook is a portfolio project built to show a complete clinic workflow end to end, not a product taking real patient data. The demo database is reset regularly, so please do not enter real medical or personal information.
