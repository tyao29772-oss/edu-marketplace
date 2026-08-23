import { formatSom } from '../lib/api';

const PAYMENT_STATUS_LABELS = {
  paid: "To'langan",
  pending: 'Kutilmoqda',
  refunded: 'Qaytarilgan',
  failed: 'Muvaffaqiyatsiz',
};

export default function DisputedBookingsList({ bookings }) {
  if (bookings.length === 0) {
    return (
      <div className="rounded-lg border border-ink/10 bg-white p-8 text-center">
        <p className="text-sm text-ink/50">Hozircha nizoli (no-show) bron yo'q.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-ink/10 bg-white">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/40">
            <th className="px-4 py-2.5 font-mono font-medium">Sana</th>
            <th className="px-4 py-2.5 font-mono font-medium">O'quvchi</th>
            <th className="px-4 py-2.5 font-mono font-medium">O'qituvchi</th>
            <th className="px-4 py-2.5 font-mono font-medium">Summa</th>
            <th className="px-4 py-2.5 font-mono font-medium">To'lov</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/5">
          {bookings.map((b) => (
            <tr key={b.id} className="hover:bg-paper/60">
              <td className="px-4 py-2.5 font-mono text-xs text-ink/60">
                {new Date(b.scheduled_at).toLocaleString('uz-UZ', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </td>
              <td className="px-4 py-2.5">
                <p className="text-ink">{b.student_name}</p>
                <p className="font-mono text-xs text-ink/40">{b.student_phone}</p>
              </td>
              <td className="px-4 py-2.5">
                <p className="text-ink">{b.teacher_name}</p>
                <p className="font-mono text-xs text-ink/40">{b.teacher_phone}</p>
              </td>
              <td className="px-4 py-2.5 font-mono text-ink">{formatSom(b.price_amount)}</td>
              <td className="px-4 py-2.5">
                <span className="rounded-full bg-ink/5 px-2 py-0.5 font-mono text-[11px] text-ink/60">
                  {b.provider ? `${b.provider} · ` : ''}
                  {PAYMENT_STATUS_LABELS[b.payment_status] || 'Nomaʼlum'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
