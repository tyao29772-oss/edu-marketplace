import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

/**
 * requiredRole berilsa — faqat o'sha rolga ega foydalanuvchi kira oladi
 * (masalan, requiredRole="admin" — admin panelni himoya qilish uchun).
 * Berilmasa — shunchaki tizimga kirganlikni tekshiradi.
 */
export default function ProtectedRoute({ children, requiredRole }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <p className="font-mono text-sm text-ink/50">Yuklanmoqda…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return children;
}
