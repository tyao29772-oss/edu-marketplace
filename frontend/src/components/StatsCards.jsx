import { formatSom } from '../lib/api';

/**
 * Backend /api/admin/stats quyidagicha qaytaradi:
 * { usersByRole, teachersByVerification, bookingsByStatus,
 *   last30DaysCommission, pendingVerificationsCount }
 * Bu yerda shu xom ma'lumotni o'qish uchun qulay kartalarga aylantiramiz.
 */
function countFor(rows, key, value) {
  return Number(rows?.find((r) => r[key] === value)?.count || 0);
}

export default function StatsCards({ stats }) {
  const studentCount = countFor(stats.usersByRole, 'role', 'student');
  const teacherCount = countFor(stats.usersByRole, 'role', 'teacher');
  const confirmedBookings = countFor(stats.bookingsByStatus, 'status', 'confirmed');
  const completedBookings = countFor(stats.bookingsByStatus, 'status', 'completed');

  const cards = [
    {
      label: "O'quvchilar",
      value: studentCount,
      accent: 'text-brand-600',
    },
    {
      label: "O'qituvchilar",
      value: teacherCount,
      accent: 'text-sage-600',
    },
    {
      label: 'Faol/tugallangan darslar',
      value: `${confirmedBookings} / ${completedBookings}`,
      accent: 'text-mustard-500',
    },
    {
      label: "So'nggi 30 kun komissiya",
      value: formatSom(Math.round(stats.last30DaysCommission)),
      accent: 'text-ink',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-lg border border-ink/10 bg-white p-4">
          <p className="font-mono text-xs uppercase tracking-wide text-ink/40">{c.label}</p>
          <p className={`mt-1.5 font-mono text-2xl font-semibold ${c.accent}`}>{c.value}</p>
        </div>
      ))}

      {stats.pendingVerificationsCount > 0 && (
        <div className="rounded-lg border border-mustard-400/40 bg-mustard-400/10 p-4 sm:col-span-2 lg:col-span-4">
          <p className="text-sm text-ink">
            <span className="font-mono font-semibold text-mustard-500">
              {stats.pendingVerificationsCount} ta
            </span>{' '}
            o'qituvchi tasdiqlanishni kutmoqda — pastdagi ro'yxatga qarang.
          </p>
        </div>
      )}
    </div>
  );
}
