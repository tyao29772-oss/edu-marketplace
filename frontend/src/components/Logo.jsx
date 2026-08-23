/**
 * Platforma logotipi — ochiq kitob + ustoz/o'quvchi bog'lanishini
 * ifodalovchi original belgi (real brendlarga taqlid qilinmagan).
 */
export default function Logo({ className = '', withWordmark = true }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 40 40" className="h-8 w-8 shrink-0" fill="none">
        <rect width="40" height="40" rx="10" fill="#161311" />
        {/* Ochiq kitob + bog'lovchi nuqta — "ustoz-o'quvchi aloqasi" ramzi */}
        <path
          d="M8 14c4-2 7-2 12 0v14c-5-2-8-2-12 0V14z"
          fill="#F3ECE2"
        />
        <path
          d="M32 14c-4-2-7-2-12 0v14c5-2 8-2 12 0V14z"
          fill="#D9481F"
        />
        <circle cx="20" cy="12" r="2.2" fill="#F3ECE2" />
      </svg>
      {withWordmark && (
        <span className="font-display text-lg font-semibold tracking-tight text-coal">
          Ustoz<span className="text-rust-500">Bor</span>
        </span>
      )}
    </div>
  );
}
