import { BrowserRouter, Routes, Route, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import ProtectedRoute from './lib/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import TeacherProfilePage from './pages/TeacherProfilePage';
import SearchResultsPage from './pages/SearchResultsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

// ---------------------------------------------------------------------
// Har bir sahifa uchun "wrapper" — useNavigate/useParams hooklarini
// sahifa komponentlariga prop sifatida uzatadi (ular router'ga bog'liq
// bo'lmasligi uchun — shu tufayli boshqa loyihalarda ham qayta
// ishlatish mumkin).
// ---------------------------------------------------------------------

function LandingRoute() {
  const navigate = useNavigate();
  return (
    <LandingPage
      onNavigateToLogin={() => navigate('/login')}
      onNavigateToRegister={() => navigate('/register')}
      onSearch={(query) => navigate(`/qidiruv?q=${encodeURIComponent(query)}`)}
    />
  );
}

function LoginRoute() {
  const navigate = useNavigate();
  const { login } = useAuth();
  return (
    <LoginPage
      onSuccess={(user) => {
        login(user);
        navigate(user.role === 'admin' ? '/admin' : '/');
      }}
      onNavigateToRegister={() => navigate('/register')}
    />
  );
}

function RegisterRoute() {
  const navigate = useNavigate();
  const { login } = useAuth();
  return (
    <RegisterPage
      onSuccess={(user) => {
        login(user);
        navigate('/');
      }}
      onNavigateToLogin={() => navigate('/login')}
    />
  );
}

function TeacherProfileRoute() {
  const { teacherId } = useParams();
  return <TeacherProfilePage teacherId={teacherId} />;
}

function SearchResultsRoute() {
  const [searchParams] = useSearchParams();
  return <SearchResultsPage query={searchParams.get('q') || ''} />;
}

function NotFoundRoute() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-paper text-center">
      <p className="font-display text-3xl font-semibold text-ink">404</p>
      <p className="text-sm text-ink/50">Bunday sahifa topilmadi.</p>
      <button onClick={() => navigate('/')} className="text-sm text-brand-600 hover:underline">
        Bosh sahifaga qaytish
      </button>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingRoute />} />
          <Route path="/login" element={<LoginRoute />} />
          <Route path="/register" element={<RegisterRoute />} />
          <Route path="/teachers/:teacherId" element={<TeacherProfileRoute />} />
          <Route path="/qidiruv" element={<SearchResultsRoute />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundRoute />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
