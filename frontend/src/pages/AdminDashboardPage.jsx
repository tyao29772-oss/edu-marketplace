import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import StatsCards from '../components/StatsCards';
import PendingTeachersList from '../components/PendingTeachersList';
import UsersTable from '../components/UsersTable';
import DisputedBookingsList from '../components/DisputedBookingsList';

const TABS = [
  { key: 'overview', label: 'Umumiy ko\'rinish' },
  { key: 'teachers', label: 'Tasdiqlash' },
  { key: 'users', label: 'Foydalanuvchilar' },
  { key: 'disputes', label: 'Nizolar' },
];

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // --- Statistika ---
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const data = await api.getAdminStats();
      setStats(data);
    } catch (err) {
      setStatsError(err.message);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // --- Tasdiqlash kutayotgan o'qituvchilar ---
  const [pendingTeachers, setPendingTeachers] = useState([]);
  const [pendingLoaded, setPendingLoaded] = useState(false);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [pendingError, setPendingError] = useState(null);

  const fetchPendingTeachers = useCallback(async () => {
    setPendingLoading(true);
    setPendingError(null);
    try {
      const data = await api.getPendingTeachers({ page: 1, limit: 50 });
      setPendingTeachers(data.teachers);
      setPendingLoaded(true);
    } catch (err) {
      setPendingError(err.message);
    } finally {
      setPendingLoading(false);
    }
  }, []);

  // --- Foydalanuvchilar ---
  const [users, setUsers] = useState([]);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState(null);
  const [userFilters, setUserFilters] = useState({ search: '', role: '', status: '' });

  const fetchUsers = useCallback(async (filters) => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const data = await api.getUsers({ ...filters, page: 1, limit: 50 });
      setUsers(data.users);
      setUsersLoaded(true);
    } catch (err) {
      setUsersError(err.message);
    } finally {
      setUsersLoading(false);
    }
  }, []);

  // --- Nizoli bronlar ---
  const [disputedBookings, setDisputedBookings] = useState([]);
  const [disputedLoaded, setDisputedLoaded] = useState(false);
  const [disputedLoading, setDisputedLoading] = useState(false);
  const [disputedError, setDisputedError] = useState(null);

  const fetchDisputedBookings = useCallback(async () => {
    setDisputedLoading(true);
    setDisputedError(null);
    try {
      const data = await api.getDisputedBookings({ page: 1, limit: 50 });
      setDisputedBookings(data.bookings);
      setDisputedLoaded(true);
    } catch (err) {
      setDisputedError(err.message);
    } finally {
      setDisputedLoading(false);
    }
  }, []);

  // Sahifa ochilganda statistikani darhol yuklaymiz
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Faqat kerakli bo'limga o'tilganda, hali yuklanmagan bo'lsa ma'lumot tortamiz
  useEffect(() => {
    if (activeTab === 'teachers' && !pendingLoaded) {
      fetchPendingTeachers();
    }
    if (activeTab === 'users' && !usersLoaded) {
      fetchUsers(userFilters);
    }
    if (activeTab === 'disputes' && !disputedLoaded) {
      fetchDisputedBookings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Foydalanuvchilar filtri o'zgarganda — 400ms debounce bilan qayta so'rov
  useEffect(() => {
    if (activeTab !== 'users') return;
    const timer = setTimeout(() => {
      fetchUsers(userFilters);
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userFilters]);

  // O'qituvchi tasdiqlansa/rad etilsa — ro'yxat va statistika yangilanadi
  function handleTeacherChanged() {
    fetchPendingTeachers();
    fetchStats();
  }

  // Foydalanuvchi bloklansa/blokdan chiqarilsa — jadval va statistika yangilanadi
  function handleUserChanged() {
    fetchUsers(userFilters);
    fetchStats();
  }

  return (
    <div className="min-h-screen bg-paper">
      {/* Tepa panel */}
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-ink/40">
              Admin panel
            </p>
            <h1 className="font-display text-lg font-semibold text-ink">
              Xush kelibsiz, {user?.full_name}
            </h1>
          </div>
          <button
            onClick={logout}
            className="rounded-lg border border-ink/15 px-4 py-2 text-sm font-medium text-ink/70 transition-colors hover:border-brick-600/40 hover:text-brick-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brick-600 focus-visible:ring-offset-2"
          >
            Chiqish
          </button>
        </div>

        {/* Bo'limlar (tab) navigatsiyasi */}
        <nav className="mx-auto flex max-w-6xl gap-1 px-6">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`relative px-4 py-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                activeTab === tab.key ? 'text-brand-600' : 'text-ink/50 hover:text-ink'
              }`}
            >
              {tab.label}
              {tab.key === 'teachers' && stats?.pendingVerificationsCount > 0 && (
                <span className="ml-1.5 rounded-full bg-mustard-400 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                  {stats.pendingVerificationsCount}
                </span>
              )}
              {activeTab === tab.key && (
                <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-brand-600" />
              )}
            </button>
          ))}
        </nav>
      </header>

      {/* Kontent */}
      <main className="mx-auto max-w-6xl px-6 py-8">
        {activeTab === 'overview' && (
          <section>
            {statsLoading && !stats && (
              <p className="font-mono text-sm text-ink/50">Statistika yuklanmoqda…</p>
            )}
            {statsError && (
              <p className="rounded-lg bg-brick-600/10 px-3 py-2 text-sm text-brick-600">
                {statsError}
              </p>
            )}
            {stats && <StatsCards stats={stats} />}
          </section>
        )}

        {activeTab === 'teachers' && (
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">
                Tasdiqlash kutayotgan o'qituvchilar
              </h2>
              <button
                onClick={fetchPendingTeachers}
                disabled={pendingLoading}
                className="text-sm text-brand-600 hover:underline disabled:opacity-50"
              >
                {pendingLoading ? 'Yangilanmoqda…' : 'Yangilash'}
              </button>
            </div>
            {pendingError && (
              <p className="mb-3 rounded-lg bg-brick-600/10 px-3 py-2 text-sm text-brick-600">
                {pendingError}
              </p>
            )}
            {pendingLoading && !pendingLoaded ? (
              <p className="font-mono text-sm text-ink/50">Yuklanmoqda…</p>
            ) : (
              <PendingTeachersList teachers={pendingTeachers} onChanged={handleTeacherChanged} />
            )}
          </section>
        )}

        {activeTab === 'users' && (
          <section>
            <h2 className="mb-4 font-display text-lg font-semibold text-ink">
              Barcha foydalanuvchilar
            </h2>
            {usersError && (
              <p className="mb-3 rounded-lg bg-brick-600/10 px-3 py-2 text-sm text-brick-600">
                {usersError}
              </p>
            )}
            <UsersTable
              users={users}
              onChanged={handleUserChanged}
              filters={userFilters}
              onFilterChange={setUserFilters}
            />
            {usersLoading && (
              <p className="mt-2 font-mono text-xs text-ink/40">Yuklanmoqda…</p>
            )}
          </section>
        )}

        {activeTab === 'disputes' && (
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">
                Nizoli bronlar (o'qituvchi kelmagan)
              </h2>
              <button
                onClick={fetchDisputedBookings}
                disabled={disputedLoading}
                className="text-sm text-brand-600 hover:underline disabled:opacity-50"
              >
                {disputedLoading ? 'Yangilanmoqda…' : 'Yangilash'}
              </button>
            </div>
            {disputedError && (
              <p className="mb-3 rounded-lg bg-brick-600/10 px-3 py-2 text-sm text-brick-600">
                {disputedError}
              </p>
            )}
            {disputedLoading && !disputedLoaded ? (
              <p className="font-mono text-sm text-ink/50">Yuklanmoqda…</p>
            ) : (
              <DisputedBookingsList bookings={disputedBookings} />
            )}
          </section>
        )}
      </main>
    </div>
  );
}
