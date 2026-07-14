import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from './components/ui/Toast';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuthStore } from './store/auth.store';

import LoginPage from './pages/auth/LoginPage';

// Preview/Test Route
import DashboardPreview from './pages/Dashboard';

// Employee
import EmployeeTicketsPage from './pages/employee/TicketsPage';
import NewTicketPage from './pages/employee/NewTicketPage';
import TicketDetailPage from './pages/employee/TicketDetailPage';
import ProfilePage from './pages/employee/ProfilePage';
import EmployeeKnowledgeBasePage from './pages/employee/KnowledgeBasePage';
import EmployeeArticleDetailPage from './pages/employee/ArticleDetailPage';

// Agent
import AgentDashboard from './pages/agent/AgentDashboard';
import AgentTicketDetail from './pages/agent/AgentTicketDetail';
import UncategorizedPage from './pages/agent/UncategorizedPage';
import AgentKnowledgeBasePage from './pages/agent/KnowledgeBasePage';
import AgentArticleDetailPage from './pages/agent/ArticleDetailPage';
import AgentArticleFormPage from './pages/agent/ArticleFormPage';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminTicketsPage from './pages/admin/AdminTicketsPage';
import AdminTicketDetail from './pages/admin/AdminTicketDetail';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminMLPage from './pages/admin/AdminMLPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AdminLogsPage from './pages/admin/AdminLogsPage';
import AdminKnowledgeBasePage from './pages/admin/KnowledgeBasePage';
import AdminArticleDetailPage from './pages/admin/ArticleDetailPage';
import AdminArticleFormPage from './pages/admin/ArticleFormPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

function RootRedirect() {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  const path = user.role === 'ADMIN' ? '/admin' : user.role === 'HR_AGENT' ? '/agent' : '/employee';
  return <Navigate to={path} replace />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<RootRedirect />} />

            {/* Employee routes */}
            <Route path="/employee" element={<ProtectedRoute allowedRoles={['EMPLOYEE']}><EmployeeTicketsPage /></ProtectedRoute>} />
            <Route path="/employee/new" element={<ProtectedRoute allowedRoles={['EMPLOYEE']}><NewTicketPage /></ProtectedRoute>} />
            <Route path="/employee/tickets/:id" element={<ProtectedRoute allowedRoles={['EMPLOYEE']}><TicketDetailPage /></ProtectedRoute>} />
            <Route path="/employee/profile" element={<ProtectedRoute allowedRoles={['EMPLOYEE']}><ProfilePage /></ProtectedRoute>} />
            
            {/* Employee KB */}
            <Route path="/employee/kb" element={<ProtectedRoute allowedRoles={['EMPLOYEE']}><EmployeeKnowledgeBasePage /></ProtectedRoute>} />
            <Route path="/employee/kb/:id" element={<ProtectedRoute allowedRoles={['EMPLOYEE']}><EmployeeArticleDetailPage /></ProtectedRoute>} />

            {/* Agent routes */}
            <Route path="/agent" element={<ProtectedRoute allowedRoles={['HR_AGENT']}><AgentDashboard /></ProtectedRoute>} />
            <Route path="/agent/uncategorized" element={<ProtectedRoute allowedRoles={['HR_AGENT']}><UncategorizedPage /></ProtectedRoute>} />
            <Route path="/agent/tickets/:id" element={<ProtectedRoute allowedRoles={['HR_AGENT']}><AgentTicketDetail /></ProtectedRoute>} />
            <Route path="/agent/profile" element={<ProtectedRoute allowedRoles={['HR_AGENT']}><ProfilePage /></ProtectedRoute>} />
            
            {/* Agent KB */}
            <Route path="/agent/kb" element={<ProtectedRoute allowedRoles={['HR_AGENT']}><AgentKnowledgeBasePage /></ProtectedRoute>} />
            <Route path="/agent/kb/new" element={<ProtectedRoute allowedRoles={['HR_AGENT']}><AgentArticleFormPage /></ProtectedRoute>} />
            <Route path="/agent/kb/:id" element={<ProtectedRoute allowedRoles={['HR_AGENT']}><AgentArticleDetailPage /></ProtectedRoute>} />
            <Route path="/agent/kb/:id/edit" element={<ProtectedRoute allowedRoles={['HR_AGENT']}><AgentArticleFormPage /></ProtectedRoute>} />

            {/* Admin routes */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/preview" element={<ProtectedRoute allowedRoles={['ADMIN']}><DashboardPreview role="admin" /></ProtectedRoute>} />
            <Route path="/admin/tickets" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminTicketsPage /></ProtectedRoute>} />
            <Route path="/admin/tickets/:id" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminTicketDetail /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminUsersPage /></ProtectedRoute>} />
            <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminCategoriesPage /></ProtectedRoute>} />
            <Route path="/admin/ml" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminMLPage /></ProtectedRoute>} />
            <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminSettingsPage /></ProtectedRoute>} />
            <Route path="/admin/logs" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminLogsPage /></ProtectedRoute>} />
            
            {/* Admin KB */}
            <Route path="/admin/kb" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminKnowledgeBasePage /></ProtectedRoute>} />
            <Route path="/admin/kb/new" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminArticleFormPage /></ProtectedRoute>} />
            <Route path="/admin/kb/:id" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminArticleDetailPage /></ProtectedRoute>} />
            <Route path="/admin/kb/:id/edit" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminArticleFormPage /></ProtectedRoute>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}