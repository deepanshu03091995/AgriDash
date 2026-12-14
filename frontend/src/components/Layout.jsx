import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Receipt,
  Sprout,
  Tractor,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge } from './ui.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/fields', label: 'Fields', icon: Map },
  { to: '/crops', label: 'Crops', icon: Sprout },
  { to: '/labor', label: 'Labor', icon: Users },
  { to: '/equipment', label: 'Equipment', icon: Tractor },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/tasks', label: 'Tasks', icon: CalendarCheck },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
];

const TITLES = {
  '/': 'Dashboard',
  '/fields': 'Field Management',
  '/crops': 'Crop Management',
  '/labor': 'Labor Management',
  '/equipment': 'Equipment Management',
  '/expenses': 'Expense Management',
  '/tasks': 'Tasks & Calendar',
  '/reports': 'Reports & Analytics',
};

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 border-b border-primary-800/60 px-5 py-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500/20 text-primary-300">
          <Sprout className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-base font-extrabold leading-tight text-white">AgriDash</p>
          <p className="text-[11px] font-medium text-primary-200/80">Farm Management</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Main navigation">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 ${
                isActive ? 'bg-primary-500/20 text-white' : 'text-primary-100/80 hover:bg-primary-500/10 hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-primary-800/60 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
            <Badge value={user?.role || ''} />
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg p-2 text-primary-100/80 hover:bg-primary-500/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const title = TITLES[location.pathname] || 'AgriDash';

  return (
    <div className="min-h-screen lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-primary-900 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-primary-900 shadow-xl" aria-label="Mobile navigation">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-primary-100 hover:bg-primary-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      {/* Topbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold text-slate-900 sm:text-xl">{title}</h1>
        </div>
      </header>

      {/* Page content */}
      <main className="mx-auto w-full max-w-7xl p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
