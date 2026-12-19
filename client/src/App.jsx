import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { I18nProvider } from './context/I18nContext';
import { MotionProvider } from './context/MotionContext';
import Layout from './components/Layout';
import AuthPage from './pages/AuthPage';
import OverviewPage from './pages/OverviewPage';
import CareerMentorPage from './pages/CareerMentorPage';
import EmotionalSupportPage from './pages/EmotionalSupportPage';
import MoodJournalPage from './pages/MoodJournalPage';
import SelfCheckPage from './pages/SelfCheckPage';
import CareerRoadmapPage from './pages/CareerRoadmapPage';
import CareerBrainPage from './pages/CareerBrainPage';
import ProfilePage from './pages/ProfilePage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen mind-canvas flex items-center justify-center text-sm font-medium text-indigo-600">
        Loading MindMentor...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  return <Layout>{children}</Layout>;
}

function PublicAuthRoute() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return <AuthPage />;
}

export default function App() {
  return (
    <I18nProvider>
      <MotionProvider>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<PublicAuthRoute />} />
            <Route path="/" element={<ProtectedRoute><OverviewPage /></ProtectedRoute>} />
            <Route path="/career-mentor" element={<ProtectedRoute><CareerMentorPage /></ProtectedRoute>} />
            <Route path="/emotional-support" element={<ProtectedRoute><EmotionalSupportPage /></ProtectedRoute>} />
            <Route path="/mood-journal" element={<ProtectedRoute><MoodJournalPage /></ProtectedRoute>} />
            <Route path="/self-check" element={<ProtectedRoute><SelfCheckPage /></ProtectedRoute>} />
            <Route path="/career-roadmap" element={<ProtectedRoute><CareerRoadmapPage /></ProtectedRoute>} />
            <Route path="/career-brain" element={<ProtectedRoute><CareerBrainPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </MotionProvider>
    </I18nProvider>
  );
}
