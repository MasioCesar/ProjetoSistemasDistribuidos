import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Monitor,
  LogOut,
  ShieldCheck,
  Zap,
  ChevronRight,
} from 'lucide-react';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/sessions',  label: 'Sessões',   Icon: Monitor },
  { to: '/mfa-setup', label: 'Segurança', Icon: ShieldCheck },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'Admin';

  async function handleLogout() {
    const redirected = await logout();
    if (!redirected) navigate('/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen bg-noir-bg font-sans">

      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside className="w-60 shrink-0 bg-noir-surface border-r border-white/5 flex flex-col">

        {/* Logo */}
        <div className="px-5 py-6 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-neon-cyan/10 border border-neon-cyan/25 flex items-center justify-center">
              <Zap className="w-4 h-4 text-neon-cyan" />
            </div>
            <div className="leading-none">
              <p className="text-noir-text text-sm font-bold tracking-widest uppercase">NeonBlock</p>
              <p className="text-noir-muted text-[10px] tracking-wider mt-0.5">Exchange</p>
            </div>
          </div>
        </div>

        {/* User badge */}
        <div className="mx-3 mt-4 px-3 py-3 rounded-xl border border-white/5 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0
              ${isAdmin ? 'bg-neon-pink/15 border border-neon-pink/25' : 'bg-neon-cyan/10 border border-neon-cyan/20'}`}>
              {isAdmin
                ? <ShieldCheck className="w-3.5 h-3.5 text-neon-pink" />
                : <span className="text-neon-cyan text-[10px] font-bold">T</span>
              }
            </div>
            <div className="min-w-0">
              <p className="text-noir-text text-xs font-medium truncate">{user?.name}</p>
              <p className={`text-[10px] font-medium mt-0.5 ${isAdmin ? 'text-neon-pink' : 'text-neon-cyan/70'}`}>
                {isAdmin ? 'Administrador' : 'Trader'}
              </p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 mt-4 space-y-0.5">
          {NAV.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all group
                ${isActive
                  ? 'bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20'
                  : 'text-noir-muted hover:text-noir-text hover:bg-white/[0.04]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-neon-cyan' : ''}`} />
                  <span className="flex-1">{label}</span>
                  {isActive && <ChevronRight className="w-3 h-3 opacity-50" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-white/5">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-noir-muted
              hover:text-neon-pink hover:bg-neon-pink/5 transition-all group"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Encerrar Sessão
          </button>
        </div>
      </aside>

      {/* ── Main ────────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
