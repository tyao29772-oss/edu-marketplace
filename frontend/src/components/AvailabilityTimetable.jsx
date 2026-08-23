const WEEKDAYS = [
  { idx: 1, label: 'Dush' },
  { idx: 2, label: 'Sesh' },
  { idx: 3, label: 'Chor' },
  { idx: 4, label: 'Pay' },
  { idx: 5, label: 'Jum' },
  { idx: 6, label: 'Shan' },
  { idx: 0, label: 'Yak' },
];

function formatTime(t) {
  // "09:00:00" -> "09:00"
  return t?.slice(0, 5);
}

/**
 * O'qituvchining bo'sh vaqtlarini maktab dars jadvaliga o'xshash
 * ustunli grid ko'rinishida chizadi. Slot bosilganda tanlangan
 * kun/vaqt yuqoriga (BookingModal'ga) uzatiladi.
 */
export default function AvailabilityTimetable({ availability = [], onSelectSlot }) {
  const byWeekday = (idx) => availability.filter((a) => a.weekday === idx);

  const hasAny = availability.length > 0;

  return (
    <div className="overflow-hidden rounded-lg border border-ink/10 bg-white">
      <div className="border-b border-ink/10 bg-ink px-4 py-2.5">
        <h3 className="font-display text-sm font-medium tracking-wide text-paper">
          Dars jadvali
        </h3>
      </div>

      {!hasAny ? (
        <p className="p-6 text-center text-sm text-ink/50">
          O'qituvchi hozircha bo'sh vaqtlarini belgilamagan.
        </p>
      ) : (
        <div className="grid grid-cols-7 divide-x divide-ink/10">
          {WEEKDAYS.map((day) => {
            const slots = byWeekday(day.idx);
            return (
              <div key={day.idx} className="flex flex-col">
                <div className="border-b border-ink/10 bg-paper py-2 text-center">
                  <span className="font-mono text-xs font-medium uppercase text-ink/60">
                    {day.label}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-1.5">
                  {slots.length === 0 ? (
                    <span className="pt-2 text-center text-ink/20">—</span>
                  ) : (
                    slots.map((slot) => (
                      <button
                        key={slot.id}
                        onClick={() => onSelectSlot?.(day, slot)}
                        className="rounded border border-sage-500/30 bg-sage-500/10 px-1.5 py-1.5 font-mono text-[11px] leading-tight text-sage-600 transition-colors hover:border-sage-500 hover:bg-sage-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-sage-500 focus-visible:ring-offset-1"
                      >
                        {formatTime(slot.start_time)}–{formatTime(slot.end_time)}
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
