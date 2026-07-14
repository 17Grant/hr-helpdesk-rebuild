import React from 'react';
import {
  LayoutGrid,
  Ticket,
  Users,
  FolderCog,
  BarChart3,
  Settings,
  BrainCircuit,
} from 'lucide-react';

const NAV_BY_ROLE = {
  admin: [
    { label: 'Overview', icon: LayoutGrid },
    { label: 'Tickets', icon: Ticket },
    { label: 'Categories', icon: FolderCog },
    { label: 'Users', icon: Users },
    { label: 'ML insights', icon: BrainCircuit },
    { label: 'Analytics', icon: BarChart3 },
    { label: 'Settings', icon: Settings },
  ],
  agent: [
    { label: 'Overview', icon: LayoutGrid },
    { label: 'My tickets', icon: Ticket },
    { label: 'Unassigned', icon: FolderCog },
  ],
};

const ROLE_LABEL = {
  admin: 'Admin',
  agent: 'HR agent',
};

export default function Sidebar({ role = 'admin', activeLabel = 'Overview', onNavigate, userName = 'Grant', userInitials = 'GT' }) {
  const items = NAV_BY_ROLE[role] ?? NAV_BY_ROLE.admin;

  return (
    <aside className="flex h-full w-60 flex-shrink-0 flex-col justify-between bg-background px-4 py-8">
      <div>
        <div className="mb-10 flex items-center gap-2 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-card bg-primary/10">
            <Ticket size={18} className="text-primary" />
          </div>
          <span className="text-sm font-semibold text-textPrimary">HR Helpdesk</span>
        </div>

        <p className="mb-3 px-2 text-xs font-medium uppercase tracking-wide text-textMuted">
          {ROLE_LABEL[role]}
        </p>

        <nav className="flex flex-col gap-1">
          {items.map(({ label, icon: Icon }) => {
            const isActive = label === activeLabel;
            return (
              <button
                key={label}
                onClick={() => onNavigate?.(label)}
                className={`flex items-center gap-3 rounded-card px-3 py-2.5 text-sm transition-colors duration-150
                  ${isActive
                    ? 'bg-surface text-primary font-medium'
                    : 'text-textMuted hover:bg-surface/60 hover:text-textPrimary'}`}
              >
                <Icon size={17} strokeWidth={2} />
                {label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-3 rounded-card bg-surface px-3 py-3">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
          {userInitials}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-textPrimary">{userName}</p>
          <p className="text-xs text-textMuted">{ROLE_LABEL[role]}</p>
        </div>
      </div>
    </aside>
  );
}