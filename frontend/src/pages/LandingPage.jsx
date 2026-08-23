import { useEffect, useState } from 'react';
import Logo from '../components/Logo';
import PartnerLogos from '../components/PartnerLogos';
import StatBadge from '../components/StatBadge';
import { api } from '../lib/api';

const BENEFITS = [
  {
    title: 'Tekshirilgan ustozlar',
    desc: 'Har bir ustoz hujjatlari va tajribasi bo\'yicha platforma tomonidan tasdiqlanadi.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M12 2l3 1.8 3.4-.1 1.4 3.1 3.1 1.4-.1 3.4L23 12l-1.2 2.3.1 3.4-3.1 1.4-1.4 3.1-3.4-.1L12 23l-2.9-1.9-3.4.1-1.4-3.1-3.1-1.4.1-3.4L0 12l1.3-2.3-.1-3.4 3.1-1.4L5.7 1.7l3.4.1L12 2z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 12l2.5 2.5L16 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'Moslashuvchan jadval',
    desc: 'O\'zingizga qulay kun va soatni tanlang — dars jadvali to\'g\'ridan-to\'g\'ri ustozning bo\'sh vaqtidan.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Xavfsiz to\'lov',
    desc: 'Click va Payme orqali to\'lang — pulingiz dars tasdiqlangunicha platformada himoyalanadi.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <rect x="2" y="6" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M2 10h20" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
];

export default function LandingPage({ onNavigateToLogin, onNavigateToRegister, onSearch }) {
  const [query, setQuery] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [subjectsError, setSubjectsError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadSubjects() {
      setSubjectsLoading(true);
      setSubjectsError(null);
      try {
        const data = await api.getSubjects();
        if (!cancelled) setSubjects(data.subjects.slice(0, 6));
      } catch (err) {
        if (!cancelled) setSubjectsError(err.message);
      } finally {
        if (!cancelled) setSubjectsLoading(false);
      }
    }
    loadSubjects();
    return () => {
      cancelled = true;
    };
  }, []);

  // Fan kartochkasi rangini indeks bo'yicha aylantirib beradi — har biri uchun
  // alohida rasm bo'lmagani sabab, brend palitrasidagi rangларда farqlanadi.
  const CARD_COLORS = ['8C5A3C', '161311', 'D9481F', '6B4226'];

  function handleQuickSearch(term) {
    setQuery(term);
    onSearch?.(term);
  }

  return (
    <div className="bg-sand">
      {/* ============ NAVBAR ============ */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-coal/70 md:flex">
          <a href="#biz-haqimizda" className="hover:text-coal">Biz haqimizda</a>
          <a href="#fanlar" className="hover:text-coal">Fanlar</a>
          <a href="#qidiruv" className="hover:text-coal">Ustozlar</a>
          <a href="#aloqa" className="hover:text-coal">Aloqa</a>
        </nav>
        <button
          onClick={onNavigateToLogin}
          className="rounded-full bg-coal px-5 py-2 text-sm font-medium text-sand transition-colors hover:bg-rust-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rust-500 focus-visible:ring-offset-2"
        >
          Kirish
        </button>
      </header>

      {/* ============ HERO ============ */}
      <section className="mx-auto max-w-6xl px-6 pb-16 pt-6 sm:pb-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div>
            <h1 className="font-display text-4xl font-semibold leading-[1.15] text-coal sm:text-5xl">
              O'z ustozingizni toping —
              <br />
              <span className="text-rust-500">o'rganing, rivojlaning</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-coal/60">
              IELTS'dan IT'gacha, maktab fanlaridan sozlangan darslargacha —
              tekshirilgan ustozlar bilan bevosita bog'laning va o'zingizga
              qulay jadvalda o'qing.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={onNavigateToRegister}
                className="rounded-full bg-rust-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-rust-500/30 transition-colors hover:bg-rust-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rust-500 focus-visible:ring-offset-2"
              >
                Ustoz toping
              </button>
              <button
                onClick={onNavigateToRegister}
                className="rounded-full border border-coal/15 px-6 py-3 text-sm font-semibold text-coal transition-colors hover:border-coal/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-coal/30 focus-visible:ring-offset-2"
              >
                Ustoz bo'lish
              </button>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute inset-4 rounded-full border-2 border-dashed border-umber-400/40" />
            <img
              src="https://placehold.co/480x600/E4D3C4/161311?text=Ustoz+%2B+O%27quvchi"
              alt="Ustoz va o'quvchi"
              className="relative mx-auto rounded-[2rem] object-cover"
            />
            <StatBadge
              className="absolute -left-4 top-8"
              value="1000+"
              label="O'quvchi"
              icon={
                <svg viewBox="0 0 24 24" fill="none" className="h-4.5 w-4.5">
                  <path d="M3 17l5-5 4 4 8-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
            <StatBadge
              className="absolute -right-4 bottom-10"
              value="150+"
              label="Tasdiqlangan ustoz"
              icon={
                <svg viewBox="0 0 24 24" fill="none" className="h-4.5 w-4.5">
                  <path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.8 7.1 18.2l.9-5.5-4-3.9 5.5-.8L12 3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
              }
            />
          </div>
        </div>
      </section>

      {/* ============ HAMKORLAR ============ */}
      <section className="bg-coal py-8">
        <PartnerLogos />
      </section>

      {/* ============ QIDIRUV ============ */}
      <section id="qidiruv" className="mx-auto max-w-3xl px-6 py-16 text-center scroll-mt-6">
        <h2 className="font-display text-2xl font-semibold text-coal sm:text-3xl">
          Ustoz yoki fan qidiring
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearch?.(query);
          }}
          className="mt-6 flex overflow-hidden rounded-full border border-coal/10 bg-white shadow-sm"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Masalan: IELTS, Python, Matematika…"
            className="flex-1 bg-transparent px-5 py-3.5 text-sm text-coal placeholder:text-coal/35 focus:outline-none"
          />
          <button
            type="submit"
            className="bg-rust-500 px-6 text-sm font-semibold text-white transition-colors hover:bg-rust-600"
          >
            Qidirish
          </button>
        </form>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {['IELTS', 'Python', 'Matematika', 'Ingliz tili'].map((s) => (
            <button
              key={s}
              onClick={() => handleQuickSearch(s)}
              className="rounded-full border border-coal/10 px-3 py-1 text-xs text-coal/60 hover:border-rust-400 hover:text-rust-500"
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      {/* ============ NIMALARGA ERISHASIZ (Biz haqimizda) ============ */}
      <section id="biz-haqimizda" className="mx-auto max-w-6xl px-6 py-16 scroll-mt-6">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          {/* Rasmlar kollaji */}
          <div className="mx-auto grid w-full max-w-sm grid-cols-2 gap-4 rounded-3xl border-2 border-dashed border-umber-400/40 p-5">
            {[
              'https://placehold.co/240x240/161311/F3ECE2?text=Ustoz+1',
              'https://placehold.co/240x240/D9481F/F3ECE2?text=Ustoz+2',
              'https://placehold.co/240x240/8C5A3C/F3ECE2?text=O%27quvchi+1',
              'https://placehold.co/240x240/6B4226/F3ECE2?text=O%27quvchi+2',
            ].map((src, i) => (
              <img key={i} src={src} alt="" className="aspect-square rounded-2xl object-cover" />
            ))}
          </div>

          {/* Foydalar ro'yxati */}
          <div>
            <p className="font-display text-2xl font-semibold text-coal sm:text-3xl">
              <span className="text-rust-500">Nega</span> UstozBor'ni tanlashadi
            </p>
            <div className="mt-8 space-y-6">
              {BENEFITS.map((b) => (
                <div key={b.title} className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-umber-100 text-umber-600">
                    {b.icon}
                  </span>
                  <div>
                    <h3 className="font-medium text-coal">{b.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-coal/55">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ OMMABOP FANLAR ============ */}
      <section id="fanlar" className="bg-coal py-16 scroll-mt-6">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center font-display text-2xl font-semibold text-sand sm:text-3xl">
            Ommabop fanlar
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-center text-sm text-sand/60">
            Fanni tanlang — o'sha yo'nalishdagi tekshirilgan ustozlarni
            ko'rasiz va bugunoq birinchi darsingizni bron qilasiz.
          </p>

          {subjectsLoading && (
            <p className="mt-10 text-center font-mono text-sm text-sand/40">Yuklanmoqda…</p>
          )}

          {!subjectsLoading && subjectsError && (
            <p className="mt-10 text-center text-sm text-rust-400">
              Fanlarni yuklab bo'lmadi. Backend ishlab turganini tekshiring.
            </p>
          )}

          {!subjectsLoading && !subjectsError && subjects.length === 0 && (
            <p className="mt-10 text-center text-sm text-sand/50">
              Hozircha fanlar qo'shilmagan. (sql/seed.sql orqali qo'shishingiz mumkin.)
            </p>
          )}

          {!subjectsLoading && !subjectsError && subjects.length > 0 && (
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
              {subjects.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => handleQuickSearch(s.name_uz)}
                  className="group w-full overflow-hidden rounded-2xl bg-sand text-left transition-transform hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-rust-500"
                >
                  <div className="relative">
                    <img
                      src={`https://placehold.co/400x260/${CARD_COLORS[i % CARD_COLORS.length]}/F3ECE2?text=${encodeURIComponent(s.name_uz)}`}
                      alt={s.name_uz}
                      className="h-40 w-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <p className="font-mono text-[11px] uppercase tracking-wide text-coal/40">
                      {s.category || 'Fan'}
                    </p>
                    <h3 className="mt-0.5 font-display text-lg font-semibold text-coal">
                      {s.name_uz}
                    </h3>
                    <p className="mt-2 text-xs font-medium text-rust-500 group-hover:underline">
                      Ustozlarni ko'rish →
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ============ QO'SHILISH CTA ============ */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-semibold leading-snug text-coal sm:text-3xl">
              Sizni ham jamoamizda ko'rishdan
              <span className="text-rust-500"> mamnunmiz</span>
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-coal/55">
              Savollaringiz bo'lsa yoki yordam kerak bo'lsa, biz doim
              yordam berishga tayyormiz.
            </p>
            <button
              onClick={onNavigateToRegister}
              className="mt-6 rounded-full bg-rust-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-rust-500/30 transition-colors hover:bg-rust-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rust-500 focus-visible:ring-offset-2"
            >
              Bizga qo'shiling
            </button>
          </div>

          <div className="relative mx-auto w-full max-w-xs">
            <div className="absolute inset-4 rounded-full border-2 border-dashed border-umber-400/40" />
            <img
              src="https://placehold.co/420x520/161311/F3ECE2?text=O%27quvchi"
              alt="O'quvchi"
              className="relative mx-auto rounded-[2rem] object-cover"
            />
            <StatBadge
              className="absolute -left-4 top-6"
              value="1000+"
              label="O'quvchi"
              icon={<span className="text-sm font-bold">↑</span>}
            />
            <StatBadge
              className="absolute -right-4 bottom-8"
              value="150+"
              label="Ustoz"
              icon={<span className="text-sm font-bold">★</span>}
            />
          </div>
        </div>
      </section>

      {/* ============ FOOTER (Aloqa) ============ */}
      <footer id="aloqa" className="border-t border-coal/10 py-10 scroll-mt-6">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
            <Logo />
            <div className="text-sm text-coal/60">
              <p className="font-mono text-xs uppercase tracking-wide text-coal/40">Aloqa</p>
              <p className="mt-1.5">
                <a href="mailto:info@ustozbor.uz" className="hover:text-rust-500">
                  info@ustozbor.uz
                </a>
              </p>
              <p className="mt-1">
                <a href="tel:+998901234567" className="hover:text-rust-500">
                  +998 90 123 45 67
                </a>
              </p>
            </div>
          </div>
          <p className="mt-8 text-xs text-coal/40">
            © {new Date().getFullYear()} UstozBor — barcha huquqlar himoyalangan
          </p>
        </div>
      </footer>
    </div>
  );
}
