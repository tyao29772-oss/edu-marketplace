import { useMemo, useState } from 'react';
import { api, formatSom } from '../lib/api';

const DURATIONS = [30, 60, 90, 120];

function nextDateForWeekday(weekday) {
  if (weekday === null || weekday === undefined) return '';
  const today = new Date();
  const diff = (weekday - today.getDay() + 7) % 7 || 7;
  const next = new Date(today);
  next.setDate(today.getDate() + diff);
  return next.toISOString().slice(0, 10);
}

export default function BookingModal({ teacher, initialContext, onClose }) {
  const { day, slot } = initialContext;

  const [subjectId, setSubjectId] = useState(teacher.subjects?.[0]?.subject_id ?? '');
  const [date, setDate] = useState(nextDateForWeekday(day?.idx));
  const [time, setTime] = useState(slot?.start_time?.slice(0, 5) || '');
  const [duration, setDuration] = useState(60);
  const [provider, setProvider] = useState('click');
  const [step, setStep] = useState('form'); // 'form' | 'submitting' | 'error'
  const [error, setError] = useState(null);

  const priceAmount = useMemo(() => {
    return Math.round((Number(teacher.price_per_hour) * duration) / 60);
  }, [teacher.price_per_hour, duration]);

  const scheduledAtIso = useMemo(() => {
    if (!date || !time) return null;
    return new Date(`${date}T${time}:00`).toISOString();
  }, [date, time]);

  const isPastMinLeadTime = useMemo(() => {
    if (!scheduledAtIso) return false;
    const minutesUntil = (new Date(scheduledAtIso) - new Date()) / 60000;
    return minutesUntil < 30;
  }, [scheduledAtIso]);

  async function handleConfirm() {
    if (!subjectId || !scheduledAtIso) return;

    setStep('submitting');
    setError(null);

    try {
      const { booking } = await api.createBooking({
        teacherId: teacher.id,
        subjectId,
        scheduledAt: scheduledAtIso,
        durationMin: duration,
      });

      const { paymentUrl } = await api.initiatePayment({
        bookingId: booking.id,
        provider,
      });

      window.location.href = paymentUrl;
    } catch (err) {
      setError(err.message);
      setStep('error');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-paper shadow-xl sm:rounded-2xl">
        {/* Sarlavha */}
        <div className="flex items-center justify-between border-b border-ink/10 bg-ink px-5 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-paper/50">
              Dars bron qilish
            </p>
            <h2 className="font-display text-lg font-medium text-paper">{teacher.full_name}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Yopish"
            className="rounded-full p-1.5 text-paper/60 hover:bg-white/10 hover:text-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-paper/50"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Fan tanlash */}
          <label className="block">
            <span className="font-mono text-xs uppercase tracking-wide text-ink/50">Fan</span>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            >
              {teacher.subjects?.map((s) => (
                <option key={s.subject_id} value={s.subject_id}>
                  {s.name_uz}
                </option>
              ))}
            </select>
          </label>

          {/* Sana va vaqt */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-mono text-xs uppercase tracking-wide text-ink/50">Sana</span>
              <input
                type="date"
                value={date}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              />
            </label>
            <label className="block">
              <span className="font-mono text-xs uppercase tracking-wide text-ink/50">Vaqt</span>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              />
            </label>
          </div>

          {isPastMinLeadTime && (
            <p className="text-xs text-brick-600">
              Darsni kamida 30 daqiqa oldin bron qiling.
            </p>
          )}

          {/* Davomiylik */}
          <div>
            <span className="font-mono text-xs uppercase tracking-wide text-ink/50">Davomiylik</span>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {DURATIONS.map((d) => (
                <button
                  key={d}
                  onClick={() => setDuration(d)}
                  className={`rounded-lg border px-2 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                    duration === d
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-ink/15 bg-white text-ink/70 hover:border-brand-400'
                  }`}
                >
                  {d} daq
                </button>
              ))}
            </div>
          </div>

          {/* Chek uslubidagi buyurtma xulosasi */}
          <div className="relative rounded-lg border border-dashed border-ink/25 bg-white p-4">
            <p className="font-mono text-[11px] uppercase tracking-widest text-ink/40">
              Buyurtma xulosasi
            </p>
            <dl className="mt-2.5 space-y-1.5 font-mono text-sm">
              <div className="flex justify-between">
                <dt className="text-ink/60">Davomiylik</dt>
                <dd className="text-ink">{duration} daqiqa</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink/60">1 soat narxi</dt>
                <dd className="text-ink">{formatSom(teacher.price_per_hour)}</dd>
              </div>
              <div className="mt-1.5 flex justify-between border-t border-dashed border-ink/20 pt-1.5 text-base font-semibold">
                <dt className="text-ink">Jami</dt>
                <dd className="text-mustard-500">{formatSom(priceAmount)}</dd>
              </div>
            </dl>
          </div>

          {/* To'lov usuli */}
          <div>
            <span className="font-mono text-xs uppercase tracking-wide text-ink/50">To'lov usuli</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                onClick={() => setProvider('click')}
                className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                  provider === 'click'
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-ink/15 bg-white text-ink/60'
                }`}
              >
                Click
              </button>
              <button
                onClick={() => setProvider('payme')}
                className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                  provider === 'payme'
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-ink/15 bg-white text-ink/60'
                }`}
              >
                Payme
              </button>
            </div>
          </div>

          {step === 'error' && (
            <p className="rounded-lg bg-brick-600/10 px-3 py-2 text-sm text-brick-600">{error}</p>
          )}

          <button
            onClick={handleConfirm}
            disabled={step === 'submitting' || !subjectId || !scheduledAtIso || isPastMinLeadTime}
            className="w-full rounded-lg bg-brand-600 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {step === 'submitting' ? 'Yuborilmoqda…' : `${formatSom(priceAmount)} to'lash`}
          </button>
        </div>
      </div>
    </div>
  );
}
