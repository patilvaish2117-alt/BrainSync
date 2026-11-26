# 🧠 BrainSync

**Student Group Study & Academic Resource Sharing Platform**

BrainSync is a collaborative full-stack academic web platform designed for university students to synchronize coursework, share peer-reviewed study notes, prepare for examinations via live study sessions, and focus together using synchronized Pomodoro timers.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** (v18.x or later)
- **npm** (v9.x or later)

---

### 2. Launch Backend Server

```bash
cd backend
npm install
npm run dev
```

The backend server will start on **`http://localhost:5000`**.  
- Health Check: `http://localhost:5000/api/health`
- Static Uploads: `http://localhost:5000/uploads`

---

### 3. Launch Frontend Client

In a separate terminal window:

```bash
cd frontend
npm install
npm run dev
```

Open your browser and navigate to **`http://localhost:5173`**.

---

## 🔑 Demo Personas & Pre-Seeded Test Credentials

For project evaluations, viva examinations, and demonstrations, you can log in using either the **One-Click Demo Pills** on the Login Page (`/login`) or manual credentials:

| Persona | Role | Email | Password | Key Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| **Dr. Sarah Mitchell** | **Platform Admin** | `admin@brainsync.edu` | `admin123` | Platform analytics, user banning/promotion, moderation queue, audit log ledger |
| **Aarav Sharma** | **Student** | `aarav@brainsync.edu` | `student123` | CS 6th Semester student, study circle creator, note contributor |
| **Vaishnavi Patil** | **Student** | `vaishnavi@brainsync.edu` | `student123` | CS 6th Semester peer, discussion contributor, active circle member |
| **Rohan Mehta** | **Student** | `rohan@brainsync.edu` | `student123` | Peer contributor |

> **Private Group Test Code:** Enter invite code **`DIST502S`** to join the private *CS502 - Distributed Systems* circle.

---

## 🌟 Key Application Features

### 1. 👥 Course-Centric Study Circles
- Create public or private study groups tailored to semester subjects.
- Private groups use unique 8-character invite codes (e.g. `DIST502S`).
- Member roster showing roles (Admin / Member), major, and karma score.

### 2. 📑 Academic Notes Repository & In-Browser PDF Preview
- Upload lecture slides, cheatsheets, and question papers (up to 25MB).
- Instant **in-browser document preview** (embedded PDF viewer with zero external plugins needed).
- Peer voting system (upvotes/downvotes) and live download tracking.
- Moderation report modal to flag inappropriate content.

### 3. ⏱️ Synchronized Group Pomodoro Focus Timer
- Synchronized focus sprints across all members connected to a study circle.
- 25-minute study cycles and 5-minute break cycles with automatic state sync.
- Built-in Web Audio chime notification triggered on cycle completion.

### 4. 💬 Real-Time Group Chat
- Dedicated channel per study circle with automatic polling synchronization.
- Message author badges, timestamps, and soft-delete capabilities.

### 5. 💡 Q&A Discussion Forum with "Accepted Solution"
- Post complex homework questions and assignment problems with tags.
- Threaded peer responses.
- The question author or group admin can verify an answer as the **Accepted Solution**, awarding study karma to the answering student.

### 6. 📅 Study Session Scheduler & RSVP
- Schedule virtual review sessions with Google Meet links, duration, and topics.
- One-click RSVP (`Attending` / `Interested`).

### 7. 🔔 In-App Notifications
- Notifications triggered for session reminders, upvotes, replies, and new members.

### 8. 🛡️ Administrator Moderation Console (`/admin`)
- Accessible exclusively by users with the `admin` role.
- **Platform Analytics**: Total users, active groups, documents, downloads, and karma counters.
- **User Management**: View, search, toggle account suspension (ban/unban), and promote roles.
- **Moderation Queue**: Inspect flagged content and resolve/dismiss complaints.
- **Audit Ledger**: Immutable timeline of all administrative interventions with origin IP and payload.

---

## 🛠️ Technology Stack

- **Frontend:**
  - React 19 + Vite 8
  - Tailwind CSS v4 (Modern `@tailwindcss/vite` engine)
  - React Router v7
  - Lucide React Icons
  - React Hot Toast
  - Axios HTTP Client
- **Backend:**
  - Node.js (ES Modules `"type": "module"`)
  - Express.js 5
  - Local JSON persistence engine (`backend/src/config/db.js` -> `backend/data/brainsync_db.json`)
  - JWT Authentication (`jsonwebtoken`) & `bcryptjs` password hashing
  - Multer file upload handling
  - Helmet security headers, CORS, and Express Rate Limit
- **Database Architecture:**
  - Local file-backed database active for instant zero-dependency execution.
  - Production-ready Supabase SQL migration preserved at `backend/supabase/migrations/001_initial_schema.sql` (16 tables, hardened RLS policies, `SECURITY DEFINER` functions, composite foreign keys).

---

## 🧪 Automated Verification Suite

To run the automated backend verification test suite:

```bash
cd backend
npm run test:e2e
```
