import { useState } from 'react';
import { api, setTokens } from '../lib/api';

/**
 * onSuccess(user) — muvaffaqiyatli kirishdan keyin parent komponent
 * foydalanuvchini kerakli sahifaga yo'naltiradi (masalan, router bilan).
 * onNavigateToRegister — "Ro'yxatdan o'tish" havolasi bosilganda chaqiriladi.
 */
export default function LoginPage({ onSuccess, onNavigateToRegister }) {
  const [phone, setPhone] = useState('+998');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { user, accessToken, refreshToken } = await api.login({ phone, password });
      setTokens({ accessToken, refreshToken });
      onSuccess?.(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4">
      <div className="w-full max-w-sm">
        {/* Kartochka tepasidagi indeks yorlig'i */}
        <p className="text-center font-mono text-xs uppercase tracking-widest text-ink/40">
          Ta'lim Marketplace
        </p>
        <h1 className="mt-1.5 text-center font-display text-2xl font-semibold text-ink">
          Xush kelibsiz
        </h1>
        <p className="mt-1 text-center text-sm text-ink/50">Hisobingizga kiring</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-xl border border-ink/10 bg-white p-6">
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
            <span className="font-mono text-xs uppercase tracking-wide text-ink/50">Parol</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            />
          </label>

          {error && (
            <p className="rounded-lg bg-brick-600/10 px-3 py-2 text-sm text-brick-600">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-brand-600 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Kirilmoqda…' : 'Kirish'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-ink/60">
          Hisobingiz yo'qmi?{' '}
          <button
            onClick={onNavigateToRegister}
            className="font-medium text-brand-600 hover:underline focus:outline-none focus-visible:underline"
          >
            Ro'yxatdan o'ting
          </button>
        </p>
      </div>
    </div>
  );
}
