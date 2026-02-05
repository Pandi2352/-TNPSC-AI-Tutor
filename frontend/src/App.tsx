import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import SyllabusBrowser from './pages/syllabus/SyllabusBrowser';
import NotesViewer from './pages/syllabus/NotesViewer';
import PracticePage from './pages/practice/PracticePage';
import MistakeNotebook from './pages/analytics/MistakeNotebook';
import SyllabusBlueprint from './pages/analytics/SyllabusBlueprint';
import AITutor from './pages/ai/AITutor';
import MockInterviewBot from './pages/ai/MockInterviewBot';
import AvatarStudioPage from './pages/ai/AvatarStudioPage';
import OnboardingPage from './pages/auth/OnboardingPage';
import QuizDashboard from './pages/quiz/QuizDashboard';
import QuizSessionPage from './pages/quiz/QuizSessionPage';

import { AuthProvider, useAuth } from './context/AuthContext';

const queryClient = new QueryClient();

// Protected Route Component
const ProtectedRoute = ({ children, requireOnboard = true }: { children: React.ReactNode, requireOnboard?: boolean }) => {
  const { user, loading } = useAuth();
  const token = localStorage.getItem('token');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (requireOnboard && user && !user.setupCompleted) {
    return <Navigate to="/onboard" replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <SyllabusBrowser />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/topic/:topicId" 
            element={
              <ProtectedRoute>
                <NotesViewer />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/practice/:topicId" 
            element={
              <ProtectedRoute>
                <PracticePage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/quiz" 
            element={
              <ProtectedRoute>
                <QuizDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/quiz/:quizId" 
            element={
              <ProtectedRoute>
                <QuizSessionPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/mistakes" 
            element={
              <ProtectedRoute>
                <MistakeNotebook />
              </ProtectedRoute>
            } 
          />
          <Route
            path="/blueprint"
            element={
              <ProtectedRoute>
                <SyllabusBlueprint />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/ai-tutor/:topicId" 
            element={
              <ProtectedRoute>
                <AITutor />
              </ProtectedRoute>
            } 
          />
          <Route
            path="/topic/:topicId/avatar"
            element={
              <ProtectedRoute>
                <AvatarStudioPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mock-interview"
            element={
              <ProtectedRoute>
                <MockInterviewBot />
              </ProtectedRoute>
            }
          />

          <Route 
            path="/onboard" 
            element={
              <ProtectedRoute requireOnboard={false}>
                <OnboardingPage />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
