import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  TicketIcon, Users, BarChart3, Settings, LogOut, Menu,
  Inbox, PlusCircle, User, Bot, FolderOpen, FileText, Moon, Sun, BookOpen,
} from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';
import { cn } from '../../utils';

const NAV_EMPLOYEE = [
  { to: '/employee', icon: Inbox, label: 'My Tickets', end: true },
  { to: '/employee/new', icon: PlusCircle, label: 'New Ticket' },
  { to: '/employee/kb', icon: BookOpen, label: 'Knowledge Base' },
  { to: '/employee/profile', icon: User, label: 'Profile' },
];

const NAV_AGENT = [
  { to: '/agent', icon: Inbox, label: 'My Tickets', end: true },
  { to: '/agent/uncategorized', icon: FolderOpen, label: 'Uncategorized' },
  { to: '/agent/kb', icon: BookOpen, label: 'Knowledge Base' },
  { to: '/agent/profile', icon: User, label: 'Profile' },
];

const NAV_ADMIN = [
  { to: '/admin', icon: BarChart3, label: 'Dashboard', end: true },
  { to: '/admin/tickets', icon: TicketIcon, label: 'All Tickets' },
  { to: '/admin/kb', icon: BookOpen, label: 'Knowledge Base' },
  { to: '/admin/users', icon: Users, label: 'Users' },
  { to: '/admin/categories', icon: FolderOpen, label: 'Categories' },
  { to: '/admin/ml', icon: Bot, label: 'ML Settings' },
  { to: '/admin/settings', icon: Settings, label: 'Settings' },
  { to: '/admin/logs', icon: FileText, label: 'System Logs' },
];

function useDark() {
  const [dark, setDark] = React.useState(() =>
    document.documentElement.classList.contains('dark')
  );
  const toggle = () => {
    document.documentElement.classList.toggle('dark');
    setDark((d) => !d);
  };
  return { dark, toggle };
}

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { dark, toggle } = useDark();

  const navItems =
    user?.role === 'ADMIN' ? NAV_ADMIN :
    user?.role === 'HR_AGENT' ? NAV_AGENT : NAV_EMPLOYEE;

  const roleLabel =
    { ADMIN: 'Admin', HR_AGENT: 'HR Agent', EMPLOYEE: 'Employee' }[user?.role ?? 'EMPLOYEE'];

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '??';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-6">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(234,88,12,0.12)' }}>
            <TicketIcon className="h-4 w-4" style={{ color: '#EA580C' }} />
          </div>
          <div>
            <p className="font-semibold text-sm" style={{ color: '#F8FAFC' }}>HR Helpdesk</p>
            <p className="text-xs" style={{ color: '#94A3B8' }}>{roleLabel} Portal</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-0.5">
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-medium transition-all duration-150',
              isActive ? 'font-semibold' : 'hover:opacity-100'
            )}
            style={({ isActive }) => isActive
              ? { background: '#151F32', color: '#EA580C' }
              : { color: '#94A3B8' }
            }
          >
            {({ isActive }) => (
              <>
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4 space-y-1">
        <div className="flex items-center gap-3 px-3 py-3 rounded-2xl mb-1"
          style={{ background: '#151F32' }}>
          <div className="h-8 w-8 rounded-full flex items-center justify-center shrink-0
            text-xs font-semibold"
            style={{ background: 'rgba(234,88,12,0.15)', color: '#EA580C' }}>
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: '#F8FAFC' }}>{user?.name}</p>
            <p className="text-xs truncate" style={{ color: '#94A3B8' }}>{user?.email}</p>
          </div>
        </div>

        <button
          onClick={toggle}
          className="flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-medium w-full transition-all duration-150"
          style={{ color: '#94A3B8' }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = '#151F32';
            (e.currentTarget as HTMLElement).style.color = '#F8FAFC';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'transparent';
            (e.currentTarget as HTMLElement).style.color = '#94A3B8';
          }}
        >
          {dark ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
          {dark ? 'Light mode' : 'Dark mode'}
        </button>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-medium w-full transition-all duration-150"
          style={{ color: '#94A3B8' }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.08)';
            (e.currentTarget as HTMLElement).style.color = '#EF4444';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'transparent';
            (e.currentTarget as HTMLElement).style.color = '#94A3B8';
          }}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#0B111E' }}>
      <aside
        className="hidden lg:flex flex-col w-60 shrink-0"
        style={{ background: '#0B111E', borderRight: '1px solid rgba(255,255,255,0.06)' }}
      >
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside
            className="relative w-72 flex flex-col"
            style={{ background: '#0B111E', borderRight: '1px solid rgba(255,255,255,0.06)' }}
          >
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header
          className="lg:hidden flex items-center justify-between px-4 h-14 shrink-0"
          style={{ background: '#0B111E', borderBottom: '1px solid rgba(255,255,255,0.06)' }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            style={{ color: '#94A3B8' }}
            className="transition-colors hover:text-white"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <TicketIcon className="h-5 w-5" style={{ color: '#EA580C' }} />
            <span className="font-semibold text-sm" style={{ color: '#F8FAFC' }}>HR Helpdesk</span>
          </div>
          <button
            onClick={toggle}
            style={{ color: '#94A3B8' }}
            className="transition-colors hover:text-white"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6" style={{ background: '#0B111E' }}>
          {children}
        </main>
      </div>
    </div>
  );
}