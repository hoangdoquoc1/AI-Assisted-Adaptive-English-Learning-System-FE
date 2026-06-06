import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Import Layouts
import LearnerLayout from '../layouts/LearnerLayout';
import AdminLayout from '../layouts/AdminLayout';

// Import Pages
import Login from '../pages/Auth/Login';
import Register from '../pages/Auth/Register';
import Dashboard from '../pages/Dashboard/Dashboard';
import AdminDashboard from '../pages/Dashboard/AdminDashboard';
import LessonList from '../pages/Lessons/LessonList';
import LessonDetail from '../pages/Lessons/LessonDetail';
import QuizSession from '../pages/Quizzes/QuizSession';
import Placement from '../pages/Placement/Placement';
import LearningPaths from '../pages/LearningPaths/LearningPaths';
import Progress from '../pages/Progress/Progress';
import Feedback from '../pages/Feedback/Feedback';
import FeedbackList from '../pages/Feedback/FeedbackList';
import UsersList from '../pages/Users/UsersList';
import QuestionsList from '../pages/Questions/QuestionsList';
import AdminLessonsList from '../pages/Lessons/AdminLessonsList';
import Notifications from '../pages/Notifications/Notifications';

// Wrapper for pages requiring authentication
interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: string;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requiredRole }) => {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  
  if (!token) {
    // Not authenticated, redirect to login
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && userStr) {
    const user = JSON.parse(userStr);
    if (user.role !== requiredRole) {
      // Role mismatch, redirect to general dashboard
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
};

// Wrapper for pages accessible only when NOT authenticated (Login, Register)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');

  if (token && userStr) {
    const user = JSON.parse(userStr);
    // Authenticated, redirect to appropriate landing page
    if (user.role === 'Admin') {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Pages */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      {/* Protected Learner Portal Routes with Sidebar Layout */}
      <Route
        element={
          <ProtectedRoute>
            <LearnerLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/lessons" element={<LessonList />} />
        <Route path="/lessons/:id" element={<LessonDetail />} />
        <Route path="/quizzes/:id" element={<QuizSession />} />
        <Route path="/quizzes/attempt/:id" element={<QuizSession />} />
        <Route path="/placement" element={<Placement />} />
        <Route path="/learning-paths" element={<LearningPaths />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/feedback" element={<Feedback />} />
        <Route path="/notifications" element={<Notifications />} />
      </Route>

      {/* Protected Admin Portal Routes with Sidebar Layout */}
      <Route
        element={
          <ProtectedRoute requiredRole="Admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/lessons" element={<AdminLessonsList />} />
        <Route path="/admin/users" element={<UsersList />} />
        <Route path="/admin/questions" element={<QuestionsList />} />
        <Route path="/admin/feedback" element={<FeedbackList />} />
      </Route>

      {/* Fallback Route */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default AppRoutes;
