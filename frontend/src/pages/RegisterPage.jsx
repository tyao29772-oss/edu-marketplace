import { useState } from 'react';
import { api, setTokens } from '../lib/api';

export default function RegisterPage({ onSuccess, onNavigateToLogin }) {
  const [role, setRole] = useState('student');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+998');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { user, accessToken, refreshToken } = await api.register({
        fullName,
        phone,
        email: email || undefined,
        password,
        role,
      });
      setTokens({ accessToken, refreshToken });
      onSuccess?.(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-sm">
        <p className="text-center font-mono text-xs uppercase tracking-widest text-ink/40">
          Ta'lim Marketplace
        </p>
        <h1 className="mt-1.5 text-center font-display text-2xl font-semibold text-ink">
          Ro'yxatdan o'tish
        </h1>
        <p className="mt-1 text-center text-sm text-ink/50">
          Bir necha daqiqada hisob yarating
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-xl border border-ink/10 bg-white p-6">
          {/* Rol tanlash */}
          <div>
            <span className="font-mono text-xs uppercase tracking-wide text-ink/50">Kim sifatida?</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                  role === 'student'
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-ink/15 bg-white text-ink/60'
                }`}
              >
                O'quvchi
              </button>
              <button
                type="button"
                onClick={() => setRole('teacher')}
                className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                  role === 'teacher'
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-ink/15 bg-white text-ink/60'
                }`}
              >
                O'qituvchi
              </button>
            </div>
            {role === 'teacher' && (
              <p className="mt-1.5 text-xs text-ink/50">
                Ro'yxatdan o'tgach, profilingiz admin tomonidan tekshiriladi.
              </p>
            )}
          </div>

          <label className="block">
            <span className="font-mono text-xs uppercase tracking-wide text-ink/50">To'liq ism</span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Abdullayev Ali"
              required
              minLength={3}
              className="mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            />
          </label>

          <label className="block">
            <span className="font-mono text-xs uppercase tracking-wide text-ink/50">
              Telefon raqam
            </span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+998901234567"
              required
              className="mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            />
          </label>

          <label className="block">
            <span className="font-mono text-xs uppercase tracking-wide text-ink/50">
              Email <span className="normal-case text-ink/30">(ixtiyoriy)</span>
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ali@example.com"
              className="mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            />
          </label>

          <label className="block">
            <span className="font-mono text-xs uppercase tracking-wide text-ink/50">Parol</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            />
            <span className="mt-1 block text-xs text-ink/40">Kamida 8 belgi</span>
          </label>

          {error && (
            <p className="rounded-lg bg-brick-600/10 px-3 py-2 text-sm text-brick-600">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-brand-600 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Yaratilmoqda…' : 'Hisob yaratish'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-ink/60">
          Hisobingiz bormi?{' '}
          <button
            onClick={onNavigateToLogin}
            className="font-medium text-brand-600 hover:underline focus:outline-none focus-visible:underline"
          >
            Kiring
          </button>
        </p>
      </div>
    </div>
  );
}
