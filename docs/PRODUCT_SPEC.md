# Product Specification & Logic

This document defines the core logic for the TNPSC AI Tutor platform, as finalized in Sprint 0.

## 🏆 Supported Exams
Initially, the platform will focus on **TNPSC Group 4**.
- **Syllabus:** General Studies, Aptitude & Mental Ability, and General Tamil/English.
- **Format:** 200 Questions, 300 Marks, 3 Hours.

---

## 🎯 Product Scope (MVP)

### ✅ What's IN
- **Authentication:** Email/Password based login.
- **Syllabus Navigation:** Browse Exam -> Subject -> Topic.
- **Notes Engine:** Bilingual notes (Markdown) with switching.
- **Practice Engine:** MCQ-based practice with explanations.
- **AI Tutor:** RAG-based chat limited to syllabus content.
- **Analytics:** Mastery scores, Trending topics, and Progress reports.
- **Mistake Notebook:** Automatic tracking of wrong answers.

### ❌ What's OUT (Post-MVP)
- **Social Features:** Leaderboards, Study Groups, Friends.
- **Expert Live Support:** Real humans answering doubts (AI only for MVP).
- **Payment Gateway:** Initial version will be free or manual access (Sprint 12 will handle deployment).
- **Mobile App:** Web-first (responsive) for MVP.
- **Dark Mode:** (Wait for polish sprint).

---

## 📈 Mastery Scoring Logic
Mastery score (0-100) is calculated per **Topic** per **User**.

### Formula (Weighted Average)
`Mastery Score = (Correct Rate * 0.6) + (Recency Factor * 0.2) + (Consistency Factor * 0.2)`

1.  **Correct Rate (60%):** `Total Correct Attempts / Total Attempts`. (Minimum 5 attempts required for full weight).
2.  **Recency Factor (20%):** Decays over time if the topic isn't practiced.
    - 100% if practiced within 3 days.
    - 50% if practiced within 7 days.
    - 0% if > 14 days.
3.  **Consistency Factor (20%):** Higher if the user gets the last 3 questions correct consecutively.

---

## 🔥 Trending Score Logic
Identifies what the community is currently struggling with.

### Signals
- **Wrong Rate:** % of users who got questions wrong in this topic in the last 7 days.
- **Doubt Intensity:** Number of AI Tutor queries related to this topic per 100 users.
- **Time Delta:** Average time spent on MCQs for this topic vs global average.

### Formula
`Trending Score = (Avg Wrong Rate * 0.5) + (Doubt Frequency * 0.3) + (Time Multiplier * 0.2)`

---

## 📊 Report Structure

### 1. Daily Study Summary
- **Focus:** What did I do today?
- **Metrics:** Topics read, MCQs attempted, Correct %, AI questions asked.
- **Insight:** "You are most active in History today. Good progress!"

### 2. Weekly Improvement Insight
- **Focus:** Am I getting better?
- **Metrics:** Mastery score growth, Mistake notebook resolution rate, Study streak.
- **Insight:** "Your Geography mastery improved by 15% this week!"

### 3. Exam Readiness (The "Big Number")
- **Focus:** Am I ready for the exam?
- **Metrics:** 
    - Syllabus coverage (Topics read).
    - Aggregate mastery score.
    - Performance in Mock Tests.
- **Status:** [Beginner, Intermediate, Advanced, Exam-Ready].

---

## 🖱️ Event Tracking List
Events to be captured for analytics and behavior tracking:

| Event Name | Data Captured | Purpose |
| :--- | :--- | :--- |
| `USER_SIGNUP` | Email, Name, Target Exam | Onboarding |
| `TOPIC_VIEW` | Topic ID, Duration | Engagement tracking |
| `SCROLL_DEPTH` | Topic ID, Depth % | Reading quality |
| `SWITCH_LANGUAGE` | From, To | Preference analysis |
| `QUESTION_ATTEMPT` | Question ID, Success, Time Spent | Mastery calculation |
| `AI_DOUBT_ASKED` | Topic ID, Query Text | Struggle detection |
| `BOOKMARK_NOTE` | Topic ID | Importance weighting |
| `MISTAKE_RETRY` | Mistake ID, Result | Learning loop validation |

---

## 🛡️ AI Guardrails (Non-Negotiables)
- **Model:** Gemini 2.5 Flash.
- **Instructional Limit:** "You are an AI for TNPSC. Only answer queries within the TNPSC syllabus."
- **Data Privacy:** Do not store or process PII (Personally Identifiable Information) in AI prompts.
- **Context Size:** Max 4k tokens per RAG request to keep latency low.
