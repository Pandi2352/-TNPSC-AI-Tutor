# API Contracts

## 🔐 Auth Modules
- `POST /auth/register` - Create new user account.
- `POST /auth/login` - Authenticate and receive JWT.
- `GET /auth/me` - Get current logged-in user profile.

## 📚 Syllabus Modules
- `GET /exams` - List all supported TNPSC exams.
- `GET /subjects?examId={id}` - List subjects for a specific exam.
- `GET /topics?subjectId={id}` - List topics for a specific subject.
- `GET /topics/:id/notes` - Get notes for a topic (supports language query param).

## ✍️ Practice Modules
- `POST /practice/session` - Initialize a MCQ session for a topic.
- `POST /practice/attempt` - Submit answer for a single question.
- `POST /practice/session/:id/finish` - Complete session and calculate score.

## 📊 Analytics & Reports
- `GET /analytics/mastery` - Get topic-wise mastery scores.
- `GET /analytics/mistakes` - Fetch entries from the Mistake Notebook.
- `GET /analytics/trending` - Get global trending struggle topics.
- `GET /reports/daily` - Get daily summary report.
- `GET /reports/readiness` - Get overall exam readiness report.

## 🤖 AI Tutor
- `POST /tutor/ask` - Ask a question to Gemini (Context: Notes).
  - Body: `{ "topicId": "...", "question": "..." }`
- `POST /tutor/explain-simpler` - Get simplified explanation for a topic.
- `POST /tutor/generate-mcq` - Generate a practice question on the fly based on a doubt.

## 📅 Events Tracking
- `POST /events` - Log user interactions (VIEW, SCROLL, etc).
