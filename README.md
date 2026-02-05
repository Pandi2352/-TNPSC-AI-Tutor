# TNPSC AI Tutor

An AI-powered learning platform designed for TNPSC (Tamil Nadu Public Service Commission) aspirants. This platform leverages Gemini 2.5 Flash for personalized coaching, mistake tracking, and trending topic analysis.

## 🚀 Tech Stack

- **Backend:** NestJS (Node.js framework)
- **Database:** MongoDB
- **Documentation:** Swagger / OpenAPI
- **AI Engine:** Gemini 2.5 Flash (RAG-based)
- **Frontend:** React (TypeScript)
- **Styling:** Tailwind CSS

## 🎯 Key Features

- **AI-First Learning:** RAG-based AI Tutor for syllabus-specific queries.
- **Adaptive Daily Quiz:** Personalized practice based on mastery and struggle tracking.
- **Mistake Notebook:** Automatic collection of weak areas for targeted revision.
- **Trending Topics:** Community-driven insights into common struggle areas.
- **Deep Analytics:** Readiness reports and daily/weekly progress tracking.

## 📁 Documentation

- [Sprint Execution Plan](./docs/SPRINT_PLAN.md)
- [Product Specification & Logic](./docs/PRODUCT_SPEC.md)
- [System Architecture](./docs/ARCHITECTURE.md)
- [Database Schema](./docs/DATABASE_SCHEMA.md)
- [API Contracts](./docs/API_CONTRACTS.md)
- [AI Integration Guidelines](./docs/AI_GUIDELINES.md)

## 🛠️ Getting Started

*(Coming soon as development begins)*

### Prerequisites
- Node.js (v18+)
- MongoDB
- Gemini API Key

### Installation
1. Clone the repository
2. Install dependencies: `npm install`
3. Set up `.env` file
4. Run dev servers: `npm run dev`

## 📸 Screenshots

| Page | Description |
|------|-------------|
| ![Syllabus Dashboard](./docs/screenshots/syllabus_dashboard.png) | **Syllabus Dashboard**: Browse subjects and track progress. |
| ![AI Notes](./docs/screenshots/notes_viewer.png) | **AI Notes Viewer**: Deep study with AI-generated notes in English/Tamil. |
| ![Quiz Dashboard](./docs/screenshots/quiz_dashboard.png) | **Quiz Dashboard**: Custom Quiz Generator & Trending News. |
| ![Quiz Session](./docs/screenshots/quiz_session.png) | **Quiz Session**: Interactive quiz taking with instant feedback. |

## 🌟 New Feature: Latest Trends & Custom Quizzes
- **Custom Quiz Generator**: Create tailored quizzes by selecting Subject, Language (En/Ta/Tanglish), and Question Count.
- **Trending News Integration**: Real-time fetching of "Current Affairs" using AI, which can be instantly converted into a quiz.
- **Dynamic AI Configuration**: The backend now supports dynamic API keys and Model selection for power users.

