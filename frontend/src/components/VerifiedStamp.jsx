/**
 * Aylana shaklidagi, biroz burilgan "rasmiy muhr" ko'rinishidagi belgi.
 * Faqat verification_status === 'verified' bo'lganda ko'rsatiladi —
 * bu platformaning ishonch (trust) signalini vizual jihatdan ta'kidlaydi.
 */
export default function VerifiedStamp({ className = '' }) {
  return (
    <div
      className={`inline-flex -rotate-6 select-none items-center gap-1.5 rounded-full border-2 border-sage-600 px-3 py-1 text-sage-600 ${className}`}
      title="Hujjatlari va tajribasi platforma tomonidan tekshirilgan"
    >
      <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5 shrink-0">
        <path
          fillRule="evenodd"
          d="M10 1.5l2.163 1.3 2.53-.088 1.026 2.323 2.323 1.026-.088 2.53L19.254 10l-1.3 2.163.088 2.53-2.323 1.026-1.026 2.323-2.53-.088L10 19.254l-2.163-1.3-2.53.088-1.026-2.323-2.323-1.026.088-2.53L.746 10l1.3-2.163-.088-2.53 2.323-1.026L5.307 2.958l2.53.088L10 1.5zm3.03 6.03a.75.75 0 00-1.06-1.06L9 9.44 7.03 7.47a.75.75 0 00-1.06 1.06l2.5 2.5a.75.75 0 001.06 0l3.5-3.5z"
          clipRule="evenodd"
        />
      </svg>
      <span className="font-mono text-[11px] font-medium uppercase tracking-wide">
        Tasdiqlangan
      </span>
    </div>
  );
}
