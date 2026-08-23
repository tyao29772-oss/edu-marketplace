/**
 * "Bizga ishonishadi" qatori uchun original, o'ylab topilgan belgilar.
 * Haqiqiy hamkorlik shartnomalari tuzilgach, shu joyga real
 * logotiplarni almashtiring — bular faqat vizual placeholder.
 */
const PARTNERS = [
  { name: 'TilPro Markazi', mark: 'T' },
  { name: 'Kelajak Akademiyasi', mark: 'K' },
  { name: 'IT Bootcamp', mark: '{ }' },
  { name: 'Bilim Fondi', mark: 'B' },
  { name: 'Raqamli Ta\'lim', mark: 'R' },
];

export default function PartnerLogos() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
      {PARTNERS.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-sand/90">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-sand/40 font-mono text-xs font-semibold">
            {p.mark}
          </span>
          <span className="text-sm font-medium">{p.name}</span>
        </div>
      ))}
    </div>
  );
}
