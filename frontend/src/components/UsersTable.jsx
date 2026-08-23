import { useState } from 'react';
import { api } from '../lib/api';

const STATUS_STYLES = {
  active: 'bg-sage-500/15 text-sage-600',
  blocked: 'bg-brick-600/15 text-brick-600',
  pending_verification: 'bg-mustard-400/15 text-mustard-500',
};

const STATUS_LABELS = {
  active: 'Faol',
  blocked: 'Bloklangan',
  pending_verification: 'Kutilmoqda',
};

export default function UsersTable({ users, onChanged, filters, onFilterChange }) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  async function handleToggleBlock(user) {
    setBusyId(user.id);
    setError(null);
    try {
      if (user.status === 'blocked') {
        await api.unblockUser(user.id);
      } else {
        await api.blockUser(user.id, 'Admin panel orqali bloklandi');
      }
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="rounded-lg border border-ink/10 bg-white">
      {/* Filterlar */}
      <div className="flex flex-wrap gap-2 border-b border-ink/10 p-4">
        <input
          type="text"
          placeholder="Ism, telefon yoki email bo'yicha qidirish…"
          value={filters.search}
          onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
          className="flex-1 rounded-lg border border-ink/15 px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        />
        <select
          value={filters.role}
          onChange={(e) => onFilterChange({ ...filters, role: e.target.value })}
          className="rounded-lg border border-ink/15 px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          <option value="">Barcha rollar</option>
          <option value="student">O'quvchi</option>
          <option value="teacher">O'qituvchi</option>
          <option value="admin">Admin</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => onFilterChange({ ...filters, status: e.target.value })}
          className="rounded-lg border border-ink/15 px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          <option value="">Barcha holatlar</option>
          <option value="active">Faol</option>
          <option value="blocked">Bloklangan</option>
          <option value="pending_verification">Kutilmoqda</option>
        </select>
      </div>

      {error && (
        <p className="mx-4 mt-3 rounded-lg bg-brick-600/10 px-3 py-2 text-sm text-brick-600">
          {error}
        </p>
      )}

      {/* Jadval */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/40">
              <th className="px-4 py-2.5 font-mono font-medium">Ism</th>
              <th className="px-4 py-2.5 font-mono font-medium">Telefon</th>
              <th className="px-4 py-2.5 font-mono font-medium">Rol</th>
              <th className="px-4 py-2.5 font-mono font-medium">Holat</th>
              <th className="px-4 py-2.5 font-mono font-medium">Ro'yxatdan o'tgan</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/5">
            {users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-ink/40">
                  Foydalanuvchi topilmadi
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="hover:bg-paper/60">
                  <td className="px-4 py-2.5 font-medium text-ink">{u.full_name}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-ink/60">{u.phone}</td>
                  <td className="px-4 py-2.5 text-ink/60">{u.role}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${STATUS_STYLES[u.status]}`}
                    >
                      {STATUS_LABELS[u.status]}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-ink/50">
                    {new Date(u.created_at).toLocaleDateString('uz-UZ')}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => handleToggleBlock(u)}
                        disabled={busyId === u.id}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                          u.status === 'blocked'
                            ? 'bg-sage-500 text-white hover:bg-sage-600'
                            : 'border border-brick-600/30 text-brick-600 hover:bg-brick-600/5'
                        }`}
                      >
                        {u.status === 'blocked' ? 'Blokdan chiqarish' : 'Bloklash'}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
