import { useState } from 'react';
import { api, formatSom } from '../lib/api';

export default function PendingTeachersList({ teachers, onChanged }) {
  const [busyId, setBusyId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);

  async function handleVerify(id) {
    setBusyId(id);
    setError(null);
    try {
      await api.verifyTeacher(id);
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(id) {
    setBusyId(id);
    setError(null);
    try {
      await api.rejectTeacher(id, reason);
      setRejectingId(null);
      setReason('');
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (teachers.length === 0) {
    return (
      <div className="rounded-lg border border-ink/10 bg-white p-8 text-center">
        <p className="text-sm text-ink/50">Hozircha tasdiqlanishi kerak bo'lgan o'qituvchi yo'q.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="rounded-lg bg-brick-600/10 px-3 py-2 text-sm text-brick-600">{error}</p>
      )}

      {teachers.map((t) => (
        <div key={t.id} className="rounded-lg border border-ink/10 bg-white p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-base font-semibold text-ink">{t.full_name}</h3>
                <span className="rounded-full bg-mustard-400/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-mustard-500">
                  {t.verification_status === 'pending' ? 'Kutilmoqda' : 'Tekshirilmagan'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink/50">{t.phone} · {t.email || 'email yo\'q'}</p>
              <p className="mt-2 max-w-lg text-sm text-ink/70">{t.bio || 'Bio kiritilmagan.'}</p>
              <p className="mt-2 text-xs text-ink/50">
                {t.experience_years ?? 0} yil tajriba · {formatSom(t.price_per_hour || 0)}/soat ·{' '}
                {t.city || 'shahar ko\'rsatilmagan'}
              </p>
              {t.verification_doc_url ? (
                <a
                  href={t.verification_doc_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-xs font-medium text-brand-600 hover:underline"
                >
                  Hujjatni ko'rish →
                </a>
              ) : (
                <p className="mt-2 text-xs text-brick-600">Hujjat yuklanmagan</p>
              )}
            </div>

            <div className="flex shrink-0 gap-2">
              <button
                onClick={() => handleVerify(t.id)}
                disabled={busyId === t.id}
                className="rounded-lg bg-sage-500 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-sage-600 disabled:opacity-50"
              >
                Tasdiqlash
              </button>
              <button
                onClick={() => setRejectingId(rejectingId === t.id ? null : t.id)}
                disabled={busyId === t.id}
                className="rounded-lg border border-brick-600/30 px-3.5 py-2 text-xs font-medium text-brick-600 transition-colors hover:bg-brick-600/5 disabled:opacity-50"
              >
                Rad etish
              </button>
            </div>
          </div>

          {rejectingId === t.id && (
            <div className="mt-3 flex gap-2 border-t border-ink/10 pt-3">
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Rad etish sababi (ixtiyoriy)"
                className="flex-1 rounded-lg border border-ink/15 px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              />
              <button
                onClick={() => handleReject(t.id)}
                disabled={busyId === t.id}
                className="rounded-lg bg-brick-600 px-4 py-2 text-xs font-medium text-white hover:bg-brick-600/90 disabled:opacity-50"
              >
                Tasdiqlash
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
