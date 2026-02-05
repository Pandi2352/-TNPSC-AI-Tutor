
<div align="center">

  <h1>📚 TNPSC AI Tutor</h1>
  
  <h3>
    <i>The Intelligent Companion for TNPSC Aspirants</i>
  </h3>

  <p>
    An AI-powered learning platform leveraging <b>Gemini 2.5 Flash</b> for personalized coaching, mistake tracking, and trending topic analysis. Master the syllabus with smart insights.
  </p>

  <p>
    <a href="#-tech-stack">Tech Stack</a> • 
    <a href="#-key-features">Features</a> • 
    <a href="#-getting-started">Getting Started</a> • 
    <a href="#-documentation">Docs</a> • 
    <a href="#-screenshots">Screenshots</a>
  </p>

  <!-- Badges -->
  <img src="https://img.shields.io/badge/Frontend-React_18-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Language-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Backend-NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/Database-MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Style-Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/AI-Gemini_2.5-8E75B2?style=for-the-badge&logo=google-bard&logoColor=white" alt="Gemini AI" />

</div>

<br />

---

## 🚀 Tech Stack

This project is built using a modern, scalable full-stack architecture:

| Component | Technology | Description |
|-----------|------------|-------------|
| **Frontend** | React (Vite) | FAST & interactive UI with TypeScript. |
| **Styling** | Tailwind CSS | Utility-first CSS framework for rapid UI development. |
| **Backend** | NestJS | Progressive Node.js framework for building efficient server-side apps. |
| **Database** | MongoDB | NoSQL database for flexible data storage (Quizzes, Users, Mistakes). |
| **AI Engine** | Gemini 2.5 Flash | RAG-based AI model for generating notes, quizzes, and analysis. |
| **Docs** | Swagger / OpenAPI | Automated API documentation. |

---

## 🎯 Key Features

### 🧠 AI-First Learning
- **RAG-Based Tutor**: Context-aware answers specific to the TNPSC syllabus.
- **Bilingual Notes**: Generate comprehensive study notes in **English, Tamil, or Tanglish**.

### 📊 Adaptive Assessment
- **Daily Quiz Generator**: Creates quizzes based on your mastery level.
- **Mistake Notebook**: Automatically tracks incorrect answers and suggests revision topics.
- **Deep Analytics**: Visual reports on performance trends and weak areas.

### 🔥 Trending & Dynamic
- **Current Affairs Integration**: Fetches real-time news and converts it into quiz questions instantly.
- **Custom Quiz Builder**: Users can define subject, difficulty, and language for on-demand practice.

---

## 🛠️ Getting Started

Follow these steps to set up the project locally.

### Prerequisites
- **Node.js** (v18 or higher)
- **MongoDB** (Local or Atlas URI)
- **Google Gemini API Key**

### 1. Clone the Repository
```bash
git clone <repository_url>
cd tnpsc-ai-tutor
```

### 2. Environment Setup
Create a `.env` file in the root (or separate `.env` in frontend/backend if preferred) and add:

```env
# Backend
MONGO_URI=mongodb://localhost:27017/tnpsc_tutor
GEMINI_API_KEY=your_api_key_here
PORT=3000

# Frontend
VITE_API_BASE_URL=http://localhost:3000
```

### 3. Install Dependencies
Since this is a monorepo-style setup:

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd frontend
npm install
```

### 4. Run the Application

**Start Backend (Dev Mode):**
```bash
cd backend
npm run start:dev
```

**Start Frontend:**
```bash
cd frontend
npm run dev
```

---

## 📁 Project Structure

```bash
tnpsc-ai-tutor/
├── backend/                # NestJS API Server
│   ├── src/
│   │   ├── events/         # Event-driven architecture modules
│   │   ├── quiz/           # Quiz generation & management
│   │   ├── users/          # User authentication & profile
│   │   └── ai/             # Gemini integration logic
│   └── ...
├── frontend/               # React + Vite Client
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Application views (Quiz, Syllabus, Dashboard)
│   │   └── services/       # API integration
│   └── ...
└── docs/                   # Detailed Documentation
```

---

## 📁 Detailed Documentation

Explore the technical details:

- 📅 [Sprint Execution Plan](./docs/SPRINT_PLAN.md)
- 🏗️ [System Architecture](./docs/ARCHITECTURE.md)
- 💾 [Database Schema](./docs/DATABASE_SCHEMA.md)
- 🔌 [API Contracts](./docs/API_CONTRACTS.md)
- 🤖 [AI Integration Guidelines](./docs/AI_GUIDELINES.md)

---

## 📸 Screenshots

| Feature | Preview |
|:-------:|:-------:|
| **Syllabus Dashboard** | <img src="./docs/screenshots/syllabus_dashboard.png" width="400" alt="Syllabus Dashboard"> |
| **AI Notes Viewer** | <img src="./docs/screenshots/notes_viewer.png" width="400" alt="Notes Viewer"> |
| **Quiz Dashboard** | <img src="./docs/screenshots/quiz_dashboard.png" width="400" alt="Quiz Dashboard"> |
| **Quiz Session** | <img src="./docs/screenshots/quiz_session.png" width="400" alt="Quiz Session"> |

---

<div align="center">
  <p>Made with ❤️ for TNPSC Aspirants</p>
</div>
