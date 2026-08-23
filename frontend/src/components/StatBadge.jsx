export default function StatBadge({ icon, value, label, className = '' }) {
  return (
    <div
      className={`flex items-center gap-2.5 rounded-xl border border-coal/5 bg-white px-3.5 py-2.5 shadow-lg shadow-coal/10 ${className}`}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rust-50 text-rust-500">
        {icon}
      </span>
      <div className="leading-tight">
        <p className="font-mono text-sm font-bold text-coal">{value}</p>
        <p className="text-xs text-coal/50">{label}</p>
      </div>
    </div>
  );
}
