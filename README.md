# PayRakshak — UPI Scam / Fraud Reporting Portal

A full-stack web app for reporting and tracking digital payment fraud incidents (fake payment
requests, phishing links, fake customer-care calls, QR code scams, OTP fraud, etc.), built for
the **Major Capstone Assessment — Problem Statement 1**.

Live app has two parts:
- **Backend** — Node.js + Express REST API with in-memory storage
- **Frontend** — Vanilla HTML / CSS / JavaScript (DOM manipulation, `fetch`, no framework)

The backend also serves the frontend as static files, so the whole app runs from a single
`npm start` on one port.

---

## Features

- File a fraud report with full client-side + server-side validation
- Browse all reports as case cards, with live search (name / UPI ID / transaction ref) and
  filters (status, incident category)
- View full case details in a modal
- Edit report details
- Update a case's status (`Pending` → `Under Review` → `Resolved` / `Rejected`)
- Delete a report (with confirmation step)
- Live case statistics on the homepage (total / pending / under review / resolved)
- Toast notifications for success/error feedback
- Fully responsive layout (mobile → desktop)

## Tech Stack

| Layer    | Tech |
|----------|------|
| Backend  | Node.js, Express.js, CORS |
| Storage  | In-memory JS array (no DB required per assessment rules) |
| Frontend | HTML5, CSS3 (Flexbox + Grid, custom properties), vanilla JavaScript (ES modules, `fetch`) |
| Fonts    | Space Grotesk (display), Inter (body), IBM Plex Mono (data/case IDs) |

---

## Project Structure

```
upi-fraud-reporting/
├── backend/
│   ├── controllers/
│   │   └── reportController.js   # CRUD business logic
│   ├── data/
│   │   └── store.js              # in-memory data store (seeded with sample reports)
│   ├── middleware/
│   │   └── validate.js           # request validation (create / update / status / id param)
│   ├── routes/
│   │   └── reportRoutes.js       # /api/reports router
│   ├── server.js                 # app entry point, serves frontend + mounts API
│   └── package.json
├── frontend/
│   ├── css/style.css
│   ├── js/app.js
│   └── index.html
└── README.md
```

---

## Getting Started

### Prerequisites
- Node.js 18+ installed

### Run it

```bash
cd backend
npm install
npm start
```

Then open **http://localhost:3001** in your browser. The Express server serves both the API
(`/api/...`) and the frontend static files, so there's nothing else to start.

For auto-restart on file changes during development:
```bash
npm run dev
```

---

## API Reference

Base URL: `http://localhost:3001/api`

| Method | Endpoint                    | Description                                  |
|--------|------------------------------|-----------------------------------------------|
| GET    | `/reports`                   | Get all reports. Supports `?search=`, `?status=`, `?incidentType=` query params |
| GET    | `/reports/:id`                | Get a single report by id |
| POST   | `/reports`                   | Create a new report |
| PUT    | `/reports/:id`                | Update report details (partial update supported) |
| PATCH  | `/reports/:id/status`         | Update just the status field |
| DELETE | `/reports/:id`                | Delete a report |
| GET    | `/meta`                       | Returns allowed `incidentTypes` and `statusValues` (used to populate dropdowns) |
| GET    | `/health`                     | Health check |

### Report object shape

```json
{
  "id": 1,
  "reporterName": "Ananya Sharma",
  "contactNumber": "9876543210",
  "email": "ananya.sharma@example.com",
  "incidentDate": "2026-08-10",
  "transactionRef": "UPI2026081012345",
  "scammerUpiId": "fakestore@okaxis",
  "amount": 4999,
  "incidentType": "Fake Payment Request",
  "description": "…",
  "status": "Pending",
  "createdAt": "2026-08-10T09:15:00.000Z",
  "updatedAt": "2026-08-10T09:15:00.000Z"
}
```

### Validation rules (enforced server-side, mirrored client-side)

- `reporterName` — required, min 2 characters
- `contactNumber` — required, valid 10-digit Indian mobile number (`^[6-9]\d{9}$`)
- `email` — optional, valid email format if provided
- `incidentDate` — required, valid date, cannot be in the future
- `amount` — required, positive number
- `incidentType` — required, must be one of the fixed category list (see `/api/meta`)
- `description` — required, min 10 characters
- `status` (on `PATCH /reports/:id/status`) — must be one of `Pending`, `Under Review`, `Resolved`, `Rejected`

### Error handling

- `400` — validation failures (returns `{ success: false, message, errors: [...] }`), invalid id params, malformed JSON body
- `404` — report not found, unknown API route
- `500` — unexpected server error

### Example requests

```bash
# Create a report
curl -X POST http://localhost:3001/api/reports \
  -H "Content-Type: application/json" \
  -d '{"reporterName":"Vikram Singh","contactNumber":"9876500000","incidentDate":"2026-08-12","amount":7500,"incidentType":"OTP Fraud","description":"Caller posed as bank staff and asked for OTP."}'

# Search + filter
curl "http://localhost:3001/api/reports?search=OTP&status=Pending"

# Update status
curl -X PATCH http://localhost:3001/api/reports/1/status \
  -H "Content-Type: application/json" \
  -d '{"status":"Resolved"}'
```

---

## Design Decisions

- **In-memory store, module-based**: `data/store.js` exposes get/create/update/remove functions
  so the "database" is swappable later (e.g. for MongoDB) without touching controllers.
- **Case-file framing**: reports are shown as numbered cases (`CASE-0001`) with a status-colored
  left border, since that's how a real fraud desk would track them — this also makes the status
  field genuinely useful rather than decorative.
- **Partial updates on `PUT`**: only the fields present in the request body are validated/changed,
  so the edit form doesn't have to resend every field.
- **Separate `PATCH /status`**: status changes are a distinct, lower-friction action (a dropdown
  in the details view) from a full edit, matching how status tracking actually gets used.
- **Client + server validation**: client-side validation gives instant feedback; server-side
  validation is the source of truth and is what's actually tested by the assessment.

## What I'd add with more time

- Persistent storage (MongoDB/PostgreSQL)
- Authentication so users only edit/delete their own reports
- File/screenshot upload as evidence
- Pagination for the case grid at scale
- Admin-only status transitions

---

## Author

Built as an individual submission for the AI Enabled SDE Bootcamp — Major Capstone Assessment.
