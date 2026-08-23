export default function StarRating({ rating = 0, count = 0, size = 'md' }) {
  const rounded = Math.round(rating * 2) / 2; // 0.5 qadam bilan
  const sizeClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4.5 w-4.5';

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => {
          const fill =
            rounded >= star ? 1 : rounded >= star - 0.5 ? 0.5 : 0;
          return (
            <span key={star} className={`relative ${sizeClass}`}>
              <svg viewBox="0 0 20 20" className={`${sizeClass} text-brand-100`} fill="currentColor">
                <path d="M9.05 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.958a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 00-.363 1.118l1.287 3.957c.3.922-.755 1.688-1.538 1.118l-3.367-2.447a1 1 0 00-1.176 0l-3.367 2.447c-.783.57-1.838-.196-1.539-1.118l1.287-3.957a1 1 0 00-.363-1.118L2.062 9.385c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.951-.69l1.286-3.958z" />
              </svg>
              {fill > 0 && (
                <svg
                  viewBox="0 0 20 20"
                  className={`${sizeClass} absolute inset-0 text-mustard-400`}
                  fill="currentColor"
                  style={{ clipPath: `inset(0 ${100 - fill * 100}% 0 0)` }}
                >
                  <path d="M9.05 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.958a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 00-.363 1.118l1.287 3.957c.3.922-.755 1.688-1.538 1.118l-3.367-2.447a1 1 0 00-1.176 0l-3.367 2.447c-.783.57-1.838-.196-1.539-1.118l1.287-3.957a1 1 0 00-.363-1.118L2.062 9.385c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.951-.69l1.286-3.958z" />
                </svg>
              )}
            </span>
          );
        })}
      </div>
      <span className="font-mono text-sm font-medium text-ink">{rating.toFixed(1)}</span>
      <span className="text-sm text-ink/50">({count} sharh)</span>
    </div>
  );
}
