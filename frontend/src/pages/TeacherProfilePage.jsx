import { useEffect, useState } from 'react';
import { api, formatSom } from '../lib/api';
import VerifiedStamp from '../components/VerifiedStamp';
import StarRating from '../components/StarRating';
import AvailabilityTimetable from '../components/AvailabilityTimetable';
import BookingModal from '../components/BookingModal';

export default function TeacherProfilePage({ teacherId }) {
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bookingContext, setBookingContext] = useState(null); // {day, slot} | null

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const { teacher } = await api.getTeacher(teacherId);
        if (!cancelled) setTeacher(teacher);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [teacherId]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-paper">
        <p className="font-mono text-sm text-ink/50">Kartochka yuklanmoqda…</p>
      </div>
    );
  }

  if (error || !teacher) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-2 bg-paper">
        <p className="font-display text-lg text-ink">Kartochka topilmadi</p>
        <p className="text-sm text-ink/50">{error || 'Bunday o\'qituvchi mavjud emas'}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper pb-24">
      <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6">
        {/* Kartochka raqami — reyestr uslubi */}
        <p className="font-mono text-xs uppercase tracking-widest text-ink/40">
          O'qituvchi kartochkasi &nbsp;№{teacher.id.slice(0, 8)}
        </p>

        {/* Sarlavha bloki */}
        <div className="mt-3 flex flex-col gap-4 border-b border-ink/10 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <img
              src={teacher.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(teacher.full_name)}`}
              alt={teacher.full_name}
              className="h-20 w-20 shrink-0 rounded-lg border border-ink/10 object-cover"
            />
            <div>
              <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                {teacher.full_name}
              </h1>
              <div className="mt-1.5">
                <StarRating rating={Number(teacher.rating_avg)} count={teacher.rating_count} />
              </div>
              <p className="mt-1 text-sm text-ink/60">
                {teacher.city || 'Shahar ko\'rsatilmagan'} · {teacher.total_lessons_completed} ta dars o'tkazgan
              </p>
            </div>
          </div>

          {teacher.verification_status === 'verified' && <VerifiedStamp />}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Chap ustun: video-vizitka, narx, fanlar */}
          <div className="space-y-5 lg:col-span-1">
            <div className="aspect-video overflow-hidden rounded-lg border border-ink/10 bg-ink">
              {teacher.video_intro_url ? (
                <video src={teacher.video_intro_url} controls className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <span className="font-mono text-xs text-paper/40">Video-vizitka yo'q</span>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-ink/10 bg-white p-4">
              <p className="font-mono text-xs uppercase tracking-wide text-ink/40">1 soat narxi</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-mustard-500">
                {formatSom(teacher.price_per_hour)}
              </p>
              <p className="mt-1 text-xs text-ink/50">{teacher.experience_years} yillik tajriba</p>
            </div>

            <div className="rounded-lg border border-ink/10 bg-white p-4">
              <p className="font-mono text-xs uppercase tracking-wide text-ink/40">Fanlar</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {teacher.subjects?.map((s) => (
                  <span
                    key={s.subject_id}
                    className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700"
                  >
                    {s.name_uz}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex gap-3 text-xs text-ink/50">
              {teacher.is_online && (
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-sage-500" /> Onlayn
                </span>
              )}
              {teacher.is_offline && (
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-600" /> Oflayn
                </span>
              )}
            </div>
          </div>

          {/* O'ng ustun: bio + jadval */}
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-lg border border-ink/10 bg-white p-5">
              <p className="font-mono text-xs uppercase tracking-wide text-ink/40">Ustoz haqida</p>
              <div className="bg-ruled mt-3 leading-7 text-ink/80">
                {teacher.bio || 'Ustoz o\'zi haqida ma\'lumot qo\'shmagan.'}
              </div>
            </div>

            <AvailabilityTimetable
              availability={teacher.availability}
              onSelectSlot={(day, slot) => setBookingContext({ day, slot })}
            />
          </div>
        </div>
      </div>

      {/* Pastda mudom ko'rinib turuvchi CTA */}
      <div className="fixed inset-x-0 bottom-0 border-t border-ink/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <div>
            <p className="font-mono text-xs text-ink/40">1 soat</p>
            <p className="font-mono text-lg font-semibold text-ink">
              {formatSom(teacher.price_per_hour)}
            </p>
          </div>
          <button
            onClick={() => setBookingContext(bookingContext || { day: null, slot: null })}
            className="rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
          >
            Bron qilish
          </button>
        </div>
      </div>

      {bookingContext && (
        <BookingModal
          teacher={teacher}
          initialContext={bookingContext}
          onClose={() => setBookingContext(null)}
        />
      )}
    </div>
  );
}
