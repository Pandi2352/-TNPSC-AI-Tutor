# TNPSC AI Tutor — Sprint Wise Execution Plan

Total duration: ~10–12 weeks
Sprint length: 1 week
Outcome: Production-ready MVP → advanced AI learning platform

---

## 🔹 Sprint 0 — Product & System Foundation (Week 0)
**Goals:**
- Lock product scope
- Freeze data models
- Decide non-negotiables (analytics, AI guardrails)

**Deliverables:**
- Final feature list (what is IN / OUT)
- MongoDB schema finalized
- API contract outline
- Gemini usage rules (RAG only)

**Tasks:**
- Define supported exams (start with Group 4)
- Define mastery scoring logic
- Define trending score logic
- Define report structure (daily/weekly/readiness)
- Decide event tracking list

---

## 🔹 Sprint 1 — Project Setup & Authentication (Week 1)
**Goals:**
- Get the system running end-to-end
- Login + basic dashboard

**Backend (NestJS):**
- Project bootstrap
- MongoDB connection
- JWT authentication
- Swagger setup
- Base modules: `AuthModule`, `UsersModule`

**Frontend (React):**
- Project setup (Vite)
- Tailwind setup
- Auth pages (Login / Register)
- Protected route handling

**APIs:**
- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`

---

## 🔹 Sprint 2 — Syllabus & Content Structure (Week 2)
**Goals:**
- User can browse exam → subject → topic
- Content DB structure live

**Backend:**
- Exams, Subjects, Topics schemas
- Read-only APIs
- Seed script for syllabus

**Frontend:**
- Exam selection UI
- Subject list page
- Topic list page
- Topic progress placeholder

**APIs:**
- `GET /exams`
- `GET /subjects?examId=`
- `GET /topics?examId=&subjectId=`

---

## 🔹 Sprint 3 — Notes Engine + Reading Analytics (Week 3)
**Goals:**
- High-quality notes experience
- Capture learning behavior

**Backend:**
- Notes schema (multi-language)
- Topic notes API
- User events API

**Frontend:**
- Notes viewer
- Language switch (TA / EN / MIX)
- Bookmark button
- Scroll tracking (75%)
- Events captured (`VIEW_TOPIC`, `SCROLL_75`, `BOOKMARK`, `SWITCH_LANGUAGE`)

**APIs:**
- `GET /topics/:id/notes`
- `POST /events`

---

## 🔹 Sprint 4 — Question Bank & Practice Engine (Week 4)
**Goals:**
- Topic-wise MCQ practice
- Capture answer-level struggles

**Backend:**
- Questions schema
- Practice session logic
- Attempts storage

**Frontend:**
- Practice UI
- Timer per question
- Submit + explanation view

**APIs:**
- `POST /practice/session`
- `POST /practice/attempt`
- `POST /practice/session/:id/finish`

---

## 🔹 Sprint 5 — Mastery Score & Mistake Notebook (Week 5)
**Goals:**
- System understands what user is weak in
- Personalized learning begins

**Backend:**
- `user_topic_stats` aggregation
- Mastery score calculation
- Mistake notebook logic
- Revision scheduling

**Frontend:**
- Topic mastery indicator
- Mistake notebook page
- Weak / medium / strong tags

**Background Job:**
- Daily mastery update
- Spaced repetition scheduling

---

## 🔹 Sprint 6 — Adaptive Daily Quiz & Repair Mode (Week 6)
**Goals:**
- Smart daily quiz
- Fix mistakes immediately

**Backend:**
- Adaptive question selector
- Repair mode logic
- Similar question retrieval

**Frontend:**
- Daily quiz CTA
- Repair flow UI: Explanation, Mini notes, Retry questions

**Logic:**
- 60% weak topics
- 30% medium
- 10% strong

---

## 🔹 Sprint 7 — Gemini Tutor (RAG-based) (Week 7)
**Goals:**
- Safe, syllabus-only AI tutor
- No hallucinations

**Backend:**
- Gemini Gateway service
- RAG retrieval from notes
- Strict JSON schema validation
- Rate limiting

**Frontend:**
- Tutor chat panel
- "Explain simpler" / Tamil explanation
- Generate MCQs button

**APIs:**
- `POST /tutor/ask`

---

## 🔹 Sprint 8 — Trending Topics Engine (Week 8)
**Goals:**
- Show what everyone struggles with
- Community intelligence

**Backend:**
- Trending aggregation job
- `trending_topic_stats` collection
- Topic insights via Gemini

**Frontend:**
- Trending page
- Trending topic detail page
- “Why trending” UI

**Signals:**
- Attempts, Wrong rate, Doubts, Avg time, Growth spike

---

## 🔹 Sprint 9 — Reports System (Week 9)
**Goals:**
- Clear progress visibility
- Motivation through data

**Backend:**
- Daily report generator
- Weekly report generator
- Readiness report logic

**Frontend:**
- Reports dashboard
- Daily / Weekly / Readiness tabs
- Charts & summaries

---

## 🔹 Sprint 10 — Mock Tests & Exam Simulation (Week 10)
**Goals:**
- Real TNPSC exam practice
- Final performance analysis

**Backend:**
- Test engine
- Timed submission
- Full test analytics

**Frontend:**
- Mock test UI
- Timer
- Result analysis page

---

## 🔹 Sprint 11 — Performance, SEO & UX Polish (Week 11)
**Goals:**
- Production quality
- Fast & SEO friendly

**Tasks:**
- API caching
- Mongo indexes
- UI polish
- Loading states
- SEO meta for topics

---

## 🔹 Sprint 12 — Production & Monitoring (Week 12)
**Goals:**
- Go live
- Observe & improve

**Tasks:**
- Deploy backend & frontend
- Environment configs
- Logging & error tracking
- Gemini usage monitoring
