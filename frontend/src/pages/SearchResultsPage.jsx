import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatSom } from '../lib/api';
import StarRating from '../components/StarRating';

/**
 * Backend hozircha o'qituvchini ism bo'yicha emas, FAN nomi bo'yicha
 * qidirishni qo'llab-quvvatlaydi (GET /api/subjects?search=...). Shu
 * sabab bu sahifa: 1) so'rovga mos fanlarni topadi, 2) tanlangan fan
 * bo'yicha tekshirilgan ustozlarni ko'rsatadi.
 */
export default function SearchResultsPage({ query }) {
  const [subjects, setSubjects] = useState([]);
  const [activeSubjectId, setActiveSubjectId] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [teachersLoading, setTeachersLoading] = useState(false);
  const [error, setError] = useState(null);

  // 1-qadam: so'rovga mos fanlarni qidirish
  useEffect(() => {
    if (!query) {
      setSubjectsLoading(false);
      return;
    }

    let cancelled = false;
    setSubjectsLoading(true);
    setError(null);

    api
      .searchSubjects(query)
      .then((data) => {
        if (cancelled) return;
        setSubjects(data.subjects);
        setActiveSubjectId(data.subjects[0]?.id ?? null);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setSubjectsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  // 2-qadam: tanlangan fan bo'yicha ustozlarni yuklash
  useEffect(() => {
    if (!activeSubjectId) {
      setTeachers([]);
      return;
    }

    let cancelled = false;
    setTeachersLoading(true);

    api
      .getSubjectTeachers(activeSubjectId, { page: 1, limit: 20 })
      .then((data) => {
        if (!cancelled) setTeachers(data.teachers);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setTeachersLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeSubjectId]);

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-widest text-ink/40">Qidiruv natijalari</p>
        <h1 className="mt-1.5 font-display text-2xl font-semibold text-ink sm:text-3xl">
          {query ? `"${query}" bo'yicha natijalar` : 'Qidiruv so\'zini kiriting'}
        </h1>

        {error && (
          <p className="mt-4 rounded-lg bg-brick-600/10 px-3 py-2 text-sm text-brick-600">{error}</p>
        )}

        {!query && (
          <p className="mt-4 text-sm text-ink/50">
            Bosh sahifadagi qidiruv orqali fan nomini (masalan, "IELTS" yoki "Matematika") kiriting.
          </p>
        )}

        {query && subjectsLoading && (
          <p className="mt-6 font-mono text-sm text-ink/50">Qidirilmoqda…</p>
        )}

        {query && !subjectsLoading && subjects.length === 0 && !error && (
          <div className="mt-6 rounded-lg border border-ink/10 bg-white p-6 text-center">
            <p className="text-sm text-ink/60">
              "{query}" bo'yicha fan topilmadi. Boshqa kalit so'z bilan qidirib ko'ring
              (masalan: IELTS, Matematika, Python).
            </p>
          </div>
        )}

        {/* Bir nechta fan mos kelsa — tanlash uchun chip'lar */}
        {subjects.length > 1 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {subjects.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSubjectId(s.id)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  activeSubjectId === s.id
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-ink/15 text-ink/60 hover:border-brand-400'
                }`}
              >
                {s.name_uz}
              </button>
            ))}
          </div>
        )}

        {/* Tanlangan fan bo'yicha ustozlar */}
        {subjects.length > 0 && (
          <div className="mt-6 space-y-3 pb-16">
            {teachersLoading && (
              <p className="font-mono text-sm text-ink/50">Ustozlar yuklanmoqda…</p>
            )}

            {!teachersLoading && teachers.length === 0 && (
              <div className="rounded-lg border border-ink/10 bg-white p-6 text-center">
                <p className="text-sm text-ink/60">
                  Bu fan bo'yicha hozircha tasdiqlangan ustoz yo'q.
                </p>
              </div>
            )}

            {!teachersLoading &&
              teachers.map((t) => (
                <Link
                  key={t.user_id}
                  to={`/teachers/${t.user_id}`}
                  className="flex items-center gap-4 rounded-lg border border-ink/10 bg-white p-4 transition-colors hover:border-brand-400"
                >
                  <img
                    src={
                      t.avatar_url ||
                      `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(t.full_name)}`
                    }
                    alt={t.full_name}
                    className="h-14 w-14 shrink-0 rounded-lg border border-ink/10 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-base font-semibold text-ink">{t.full_name}</h3>
                    <div className="mt-0.5">
                      <StarRating rating={Number(t.rating_avg)} count={t.rating_count} size="sm" />
                    </div>
                    {t.bio && <p className="mt-1 truncate text-sm text-ink/50">{t.bio}</p>}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm font-semibold text-mustard-500">
                      {formatSom(t.price_per_hour)}
                    </p>
                    <p className="text-xs text-ink/40">soatiga</p>
                  </div>
                </Link>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
