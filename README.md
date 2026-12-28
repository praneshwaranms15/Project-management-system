# Employee Work Management System (EWMS)

Production-ready Employee Work Management System similar to Jira, with attendance management, leave tracking, task management, real-time notifications, and comprehensive reporting.

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React.js, Material UI, React Router, Axios, Redux Toolkit, React Hook Form, Chart.js |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Auth | JWT (Access + Refresh), bcrypt |
| Mail | Nodemailer (Gmail SMTP) |
| Upload | Multer |
| Realtime | Socket.io |
| Docs | Swagger, Postman |

## Features

### Authentication
- Admin creates employees with auto-generated username & secure password
- Welcome email with credentials
- Force password change on first login
- Forgot password via OTP email
- Refresh tokens, session/login/device history, IP logging
- Auto logout after inactivity

### Attendance
- Check In → Lunch Out → Lunch In → Check Out workflow
- Auto-calculated working hours, lunch duration, late arrival, early checkout
- Status: Present, Half Day, Absent, Weekend, Holiday
- Admin manual edit

### Leave Management
- Types: Casual, Sick, Permission, WFH
- Apply / Approve / Reject with balance tracking

### Task & Project Management
- Projects with priority, status, progress
- Tasks with assignment, status workflow, progress %, comments, screenshots
- Subtasks/checklist, activity log, timeline
- Kanban board with drag & drop
- Task dependencies, recurring tasks support

### Dashboards
- Admin: attendance, tasks, projects, leaves, charts, recent activity
- Employee: attendance buttons, tasks, hours, leaves, notifications

### Extra Features
- Daily work log, timesheet, daily targets
- Calendar (leaves, deadlines, birthdays, holidays, meetings)
- Internal chat, notes/sticky notes, meeting scheduler
- Announcements, employee rankings, performance scoring
- Global search, audit logs, reports (PDF/Excel/CSV)
- Dark/light theme, PWA support, mobile responsive

## Project Structure

```
jira/
├── backend/
│   ├── config/          # DB, Swagger
│   ├── controllers/     # MVC controllers
│   ├── middleware/      # Auth, validation, upload, errors
│   ├── models/          # Mongoose models
│   ├── routes/          # API routes
│   ├── services/        # Email, notifications, attendance
│   ├── utils/           # Helpers
│   ├── uploads/         # File storage
│   ├── emails/          # Email templates
│   ├── swagger/         # API docs
│   ├── seed.js          # Seed data
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI
│   │   ├── pages/       # Route pages
│   │   ├── layouts/     # Sidebar, Navbar
│   │   ├── hooks/       # Custom hooks
│   │   ├── redux/       # Store & slices
│   │   ├── services/    # API clients
│   │   ├── utils/       # Theme, helpers
│   │   └── styles/
│   └── public/          # PWA assets
├── docs/                # Postman collection
├── docker-compose.yml
└── README.md
```

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB 6+
- (Optional) Docker & Docker Compose

### 1. Clone & Install

```bash
cd jira
cd backend && npm install
cd ../frontend && npm install
```

### 2. Environment

```bash
cp .env.example backend/.env
# Edit backend/.env with your MongoDB URI and SMTP credentials
```

### 3. Seed / Cleanup (live-safe)

```bash
cd backend
npm run seed      # creates admin + settings only (does NOT wipe data)
npm run cleanup   # removes demo/duplicate data before go-live
```

### 4. Run

```bash
# Terminal 1 - Backend (port 5000)
cd backend && npm run dev

# Terminal 2 - Frontend (port 3000)
cd frontend && npm run dev
```

Open http://localhost:3000

### Docker

```bash
docker-compose up -d --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Swagger: http://localhost:5000/api-docs

After Docker start, seed data:

```bash
docker-compose exec backend node seed.js
```

## Default Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | `anushya@gmail.com` | `9047754194` |

Create employees from Admin → Employees (credentials are emailed via SMTP).

## API Documentation

- **Swagger UI**: http://localhost:5000/api-docs
- **Postman**: Import `docs/EWMS.postman_collection.json`

### Response Format

```json
{
  "success": true,
  "message": "Success",
  "data": {}
}
```

Paginated:

```json
{
  "success": true,
  "message": "Success",
  "data": [],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10,
    "hasNext": true,
    "hasPrev": false
  }
}
```

### Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/employees` | Create employee (Admin) |
| POST | `/api/attendance/check-in` | Check in |
| POST | `/api/attendance/lunch-out` | Lunch out |
| POST | `/api/attendance/lunch-in` | Lunch in |
| POST | `/api/attendance/check-out` | Check out |
| POST | `/api/leaves` | Apply leave |
| PUT | `/api/leaves/:id/review` | Approve/reject leave |
| GET/POST | `/api/projects` | Projects |
| GET/POST | `/api/tasks` | Tasks |
| GET | `/api/tasks/kanban` | Kanban board |
| GET | `/api/dashboard/admin` | Admin dashboard |
| GET | `/api/dashboard/employee` | Employee dashboard |
| GET | `/api/reports/export/:type/:format` | Export reports |
| GET | `/api/search?q=` | Global search |
| GET | `/api/calendar` | Calendar events |

## Gmail SMTP Setup

1. Enable 2-Factor Authentication on your Google account
2. Generate an [App Password](https://myaccount.google.com/apppasswords)
3. Set in `.env`:

```
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_16_char_app_password
```

## Security

- Helmet, CORS, rate limiting
- MongoDB injection sanitization
- Input validation (express-validator)
- JWT access + refresh tokens
- Role-based authorization (Admin / Employee)
- bcrypt password hashing (12 rounds)
- Environment variables for secrets

## License

MIT
# Jira
