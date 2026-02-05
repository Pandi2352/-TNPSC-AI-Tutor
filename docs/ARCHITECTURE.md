# System Architecture

## 🏗️ High-Level Overview

The TNPSC AI Tutor is built on a modern MERN-like stack (using NestJS for the backend) with an AI layer powered by Google's Gemini 2.5 Flash.

### Components
1.  **Frontend (React TS):** A responsive web application built with Vite, Tailwind CSS, and TanStack Query for data fetching.
2.  **Backend (NestJS):** A modular REST API following SOLID principles.
3.  **Database (MongoDB):** A flexible NoSQL database to handle syllabus, user progress, and event logs.
4.  **AI Layer (Gemini 2.5 Flash):** Integrated via the Gemini API, focused on Retrieval-Augmented Generation (RAG).

## 📊 Data Flow

### Learning Loop
1.  **Consumption:** User reads notes -> Frontend sends `VIEW_TOPIC` / `SCROLL` events -> Backend stores events.
2.  **Practice:** User takes MCQ quiz -> Backend evaluates answers -> Updates `user_topic_stats`.
3.  **Analysis:** Background jobs aggregate stats -> Calculate Mastery Scores -> Generate Mistake Notebook.
4.  **Remediation:** AI Tutor (Gemini) retrieves specific node context -> Explains concepts -> Suggests repair questions.

### AI Integration (RAG)
- **Prompting:** Instead of generic AI chat, prompts are strictly grounded in the database syllabus/notes.
- **Context injection:** When a user asks a question, the backend fetches relevant `Topic` and `Notes` data to include in the system prompt.

## 🛡️ Security & Reliability

- **Authentication:** JWT-based auth with refresh tokens.
- **AI Guardrails:** Input filtering and strict JSON schema responses from Gemini.
- **Rate Limiting:** Protect Gemini API costs and backend resources.
- **Monitoring:** Sentry for error tracking and custom dashboards for AI performance.
