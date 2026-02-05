# Database Schema (MongoDB)

## 🗂️ Core Collections

### 1. `users`
- `_id`: ObjectId
- `email`: String (Unique)
- `password`: String (Hashed)
- `name`: String
- `targetExamId`: ObjectId (Ref: Exams)
- `createdAt`: Date
- `updatedAt`: Date

### 2. `exams`
- `_id`: ObjectId
- `name`: String (e.g., "Group 4", "Group 2")
- `description`: String
- `active`: Boolean

### 3. `subjects`
- `_id`: ObjectId
- `examId`: ObjectId (Ref: Exams)
- `name`: String (e.g., "General Science", "History")
- `order`: Number

### 4. `topics`
- `_id`: ObjectId
- `subjectId`: ObjectId (Ref: Subjects)
- `name`: String
- `notes`: {
    `en`: String (Markdown),
    `ta`: String (Markdown),
    `mix`: String (Markdown)
  }
- `order`: Number

### 5. `questions`
- `_id`: ObjectId
- `topicId`: ObjectId (Ref: Topics)
- `question`: String
- `options`: [String]
- `correctOption`: Number (Index)
- `explanation`: String
- `difficulty`: Enum ["Easy", "Medium", "Hard"]

### 6. `user_events`
- `_id`: ObjectId
- `userId`: ObjectId (Ref: Users)
- `topicId`: ObjectId (Ref: Topics)
- `eventType`: Enum ["VIEW", "SCROLL_75", "BOOKMARK", "DOUBT"]
- `timestamp`: Date

### 7. `user_topic_stats` (The Analytics Core)
- `_id`: ObjectId
- `userId`: ObjectId (Ref: Users)
- `topicId`: ObjectId (Ref: Topics)
- `masteryScore`: Number (0-100)
- `totalAttempts`: Number
- `correctAttempts`: Number
- `lastAttemptDate`: Date
- `weakAreas`: [String]

### 8. `mistake_notebook`
- `_id`: ObjectId
- `userId`: ObjectId (Ref: Users)
- `questionId`: ObjectId (Ref: Questions)
- `userAnswer`: Number
- `resolved`: Boolean
- `retryCount`: Number
- `nextReviewDate`: Date (Spaced Repetition)

### 9. `trending_topic_stats`
- `_id`: ObjectId
- `topicId`: ObjectId (Ref: Topics)
- `globalWrongRate`: Number
- `totalDoubts`: Number
- `lastAnalyzed`: Date
