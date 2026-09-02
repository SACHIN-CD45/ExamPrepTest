# Student / User Panel — Codebase Audit & Architecture Roadmap

**Date:** 2026-08-27  
**Scope:** Student / User Panel (`frontend/`) & MERN Backend (`backend/`) Integration  
**Version:** 2.4.0 Production Ready

---

## 1. Existing Architecture Summary

- **Frontend (`frontend/`)**:
  - **Stack**: React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons, TanStack Query, Zustand (`useStore.ts`), React Router v7.
  - **Platform Targets**: Mobile Web, Desktop Web, Android & iOS (via Capacitor).
  - **State Architecture**: Zustand reactive store (`useStore.ts`) + TanStack Query caching (`studentApi` Axios client).
- **Backend (`backend/`)**:
  - **Stack**: Node.js, Express.js (ESM), MongoDB, Mongoose, Socket.IO, JWT, bcryptjs, multer.
  - **Port**: `5001` (`http://localhost:5001/api`).
- **Super Admin (`superAdmin/`)**:
  - Standalone SaaS Control Suite on Port `5174` (`http://127.0.0.1:5174/`).

---

## 2. Existing Routes & Screens (Student Panel)

| Route | Component | Purpose | Current State |
| :--- | :--- | :--- | :--- |
| `/user/home` | `HomeScreen.tsx` | Dashboard with Live Mock Hero, Categories, Exam discovery, continue learning, and AI coach | Partially store-based; upgrading to real MongoDB API & Live Slider. |
| `/user/exams` | `ExamsScreen.tsx` | Central & State Exam explorer with Category & Qualification filters | Connects to `GET /api/exams` and `GET /api/categories`. |
| `/user/tests` | `MockTestsScreen.tsx` | Full Mocks, Sectionals, PYQs, Live Tests list | Connected to `GET /api/tests`. |
| `/user/tests/:id/instructions` | `TestInstructionsScreen.tsx` | Exam blueprint, marking rules, section breakdown, and readiness checklist | Loads test details from API. |
| `/user/tests/:id/engine` | `TestEngineScreen.tsx` | Fullscreen distraction-free CBT test engine with countdown timer, question palette, and autosave | Implemented; needs server-authoritative timer & autosave endpoint. |
| `/user/results/:id` | `ResultScreen.tsx` | Scorecard, AIR Rank, Percentile, Section breakdown, and question solutions | Upgrading to real MongoDB evaluation payload. |
| `/user/live-tests` | `LiveTestsScreen.tsx` | Live test schedule and active arena rooms | Connects to Socket.IO & `GET /api/live-tests`. |
| `/user/leaderboard` | `LeaderboardScreen.tsx` | Real candidate rankings from MongoDB `TestAttempt` records | Needs direct MongoDB attempt aggregation. |
| `/user/notes` | `NotesScreen.tsx` | High-yield revision capsules with PDF attachments | Connects to `GET /api/notes`. |
| `/user/profile` | `ProfileScreen.tsx` | User statistics, target exam, streak, and preferences | Needs backend persistence. |
| `/user/notifications` | `NotificationsScreen.tsx`| Real-time push announcements dispatched by Super Admin | Connects to `GET /api/notifications` & Socket.IO. |

---

## 3. Database Models in MongoDB (`backend/models/`)

1. `Category.js` (Central, State, Schooling, College)
2. `State.js` (Indian States & UTs)
3. `Qualification.js` (10th, 12th, Graduate, etc.)
4. `Subject.js` (Quant, Reasoning, GA, English)
5. `Exam.js` (Conducting authority, duration, marks, marking rules)
6. `Question.js` (MCQ repository, options, answer key, explanation)
7. `Test.js` (Test paper config with immutable `questionSnapshots`)
8. `TestAttempt.js` (Real candidate scorecards, AIR rank, accuracy %, section metrics)
9. `Note.js` (Revision capsules & PDF attachments)
10. `Notification.js` (Broadcast messages)
11. `User.js` (Students, Admins, Super Admins)
12. `AuditLog.js` (Admin compliance ledger)
13. `ImportJob.js` (Bulk CSV history)

---

## 4. Audit Findings: Identified Gaps & Fake Data Locations to Replace

1. **Live Test Hero Slider on Home**:
   - Currently renders a single static live test.
   - **Fix**: Build a responsive, multi-card slider/carousel that automatically slides smoothly across 1 or more live mock tests fetched dynamically from `GET /api/tests?type=live`.
2. **Server-Authoritative Timer & Autosave**:
   - Backend needs dedicated `POST /api/attempts/:id/autosave` to record answers in real-time as the candidate clicks options.
3. **Hardcoded Leaderboard & Ranks**:
   - Replace demo leaderboard arrays with direct queries against `TestAttempt` sorted by `score: -1, accuracy: -1, timeSpentSeconds: 1`.
4. **AI Performance Coach & Weak Area Analytics**:
   - Integrate structured AI analysis calculating strong topics, weak topics, and personalized remedial note/test recommendations from actual attempt errors.
5. **Anti-Cheating Integrity Logger**:
   - Record window blur, tab switch, and fullscreen exit events into the attempt record.

---

## 5. Implementation Roadmap (Phases 1 to 9)

- **Phase 1**: Architecture & API client consolidation (`frontend/src/lib/api.ts`).
- **Phase 2**: Dynamic Home Screen with **Live Test Multi-Card Carousel Slider**, Categories & Exam discovery.
- **Phase 3**: Robust CBT Test Engine with Server-authoritative timer & autosave.
- **Phase 4**: Real Evaluation, Scorecard, All-India Rank, and Question Solutions.
- **Phase 5**: Real AI Performance Coach & Topic Mastery (`/performance`).
- **Phase 6**: Live Tests with Socket.IO & Realtime Leaderboards.
- **Phase 7**: Dynamic Notes, Bookmarks, Notifications, and Profile.
- **Phase 8**: Anti-Cheat Integrity Monitoring.
- **Phase 9**: Full Verification & Production QA.
