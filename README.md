# CareerBridge — Student-Mentor Platform

CareerBridge is a full-stack mentorship and mock-interview platform designed to connect students with industry mentors. It features role-based portals for **Students**, **Mentors**, and **Administrators**, real-time messaging, live mock-interview rooms, structured rubric evaluations, and automated email notifications.

---

## Key Features

### Student Portal
* **Mentor Discovery & Matching:** Browse matched mentors and track mentorship progress via a guided student journey dashboard.
* **Mock Interview Booking:** Schedule mock interviews with policy guidelines, waiting rooms, and live video/interactive interview sessions.
* **Evaluations & Feedback:** Receive detailed rubric-based mock interview evaluations and track action items.
* **Real-Time Messaging:** Chat directly with assigned mentors via Socket.IO.

### Mentor Portal
* **Session & Interview Management:** Manage upcoming mentoring sessions and conduct live mock interviews.
* **Student Progress Tracking:** View assigned students, review session histories, and communicate in real time.

### Admin Portal
* **User & Matching Management:** Oversee student and mentor onboarding, manage mentor-student pairings, and handle contact inquiries.
* **Platform Analytics:** Monitor platform activity through a centralized administrative dashboard.

---

## Tech Stack

* **Frontend:** React, TypeScript, Vite, TanStack Router, Socket.IO Client
* **Backend:** Node.js, Express, Socket.IO, Nodemailer (SMTP)
* **Database:** MySQL
* **Testing:** Playwright (End-to-End Portal Flow Automation)

---

## Project Structure

```text
Mentorship-Platform/
├── backend/                                # Node.js, Express, MySQL & Socket.IO server
│   ├── services/
│   │   └── communicationRoutes.js          # Real-time messaging & communication endpoints
│   ├── migrate_mock_interview_rubric.js    # Database migration script for interview rubrics
│   └── mock-backend.js                     # Main backend entry point
├── CareerBridge-Student-Mentor-Platform/   # React + TypeScript + TanStack Router frontend
│   ├── src/
│   │   ├── components/                     # UI components (LiveInterviewRoom, ActionTracker, etc.)
│   │   ├── data/                           # Domain mappings & localization translations
│   │   ├── hooks/                          # Custom React hooks (useAuth, etc.)
│   │   ├── lib/                            # Socket.IO client configuration
│   │   └── routes/                         # File-based routes for Student, Mentor & Admin portals
│   └── pw-runner/                          # Playwright end-to-end test suite
│       └── test_all_portal_flows.js        # Automated tests across all user portals
├── generate_pdf.py                         # Python utility for PDF document generation
└── .gitignore                              # Excludes dependencies, backups, and sensitive credentials
```

---

## Getting Started

### Prerequisites
* **Node.js** (v18 or higher)
* **MySQL** (running locally or via a cloud provider)
* **Python 3** (optional, for running `generate_pdf.py`)

### 1. Clone the Repository
```bash
git clone https://github.com
cd Mentorship-Platform
```

### 2. Configure and Start the Backend
```bash
cd backend
npm install
```

Create a `.env` file inside the `backend/` folder with your database and SMTP credentials:
```env
PORT=8081
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=careerbridge
SMTP_HOST=://gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

Run the database migration (if setting up fresh) and start the server:
```bash
node migrate_mock_interview_rubric.js
node mock-backend.js
```
The backend will listen on `http://localhost:8081`.

### 3. Start the Frontend
Open a new terminal window:
```bash
cd CareerBridge-Student-Mentor-Platform
npm install
npm run dev -- --host
```
The frontend will run on `http://localhost:5173`.

---

## Running End-to-End Tests

With both the backend (`8081`) and frontend (`5173`) servers running, open a third terminal inside `pw-runner`:
```bash
cd CareerBridge-Student-Mentor-Platform/pw-runner
npm install
npx playwright install chromium
node test_all_portal_flows.js
```

---

## Deployment Architecture

* **Frontend:** Deployed on **Vercel** (Root Directory set to `CareerBridge-Student-Mentor-Platform`).
* **Backend:** Deployed on **Render** (Persistent Web Service to support live Socket.IO connections).
* **Database:** Hosted on a cloud MySQL provider.
