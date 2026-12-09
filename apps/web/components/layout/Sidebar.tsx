'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, FolderKanban, BarChart3,
  Settings, LogOut, CheckSquare, ChevronRight, CalendarDays,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import { useAuth } from '@/hooks/useAuth';
import { getInitials } from '@/lib/utils';
import { LiveSessionButton } from '@/components/sessions/LiveSessionButton';

const navItems = [
  { label: 'Tableau de bord', href: '/dashboard', icon: LayoutDashboard, roles: ['OWNER', 'COMMITTEE_MEMBER', 'ADMIN', 'OBSERVER'] },
  { label: 'Mes projets', href: '/dashboard/projects', icon: FolderKanban, roles: ['OWNER', 'ADMIN'] },
  { label: 'Comité', href: '/dashboard/committee', icon: CheckSquare, roles: ['COMMITTEE_MEMBER', 'ADMIN'] },
  { label: 'Sessions TTM', href: '/dashboard/sessions', icon: CalendarDays, roles: ['COMMITTEE_MEMBER', 'ADMIN'] },
  { label: 'Analytiques', href: '/dashboard/analytics', icon: BarChart3, roles: ['ADMIN', 'OBSERVER'] },
  { label: 'Administration', href: '/dashboard/admin', icon: Settings, roles: ['ADMIN'] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const { logout } = useAuth();

  const visibleItems = navItems.filter(
    (item) => !user?.role || item.roles.includes(user.role),
  );

  return (
    <aside className="w-64 min-h-screen bg-[#1B3A5C] flex flex-col">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#3B82F6] rounded-md flex items-center justify-center">
            <ChevronRight className="text-white" size={18} />
          </div>
          <span className="text-white font-bold text-lg tracking-tight">TTMFlow</span>
        </div>
        <p className="text-white/40 text-xs mt-1">Pilotage Time-To-Market</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {visibleItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors',
                isActive
                  ? 'bg-white/10 text-white'
                  : 'text-white/60 hover:bg-white/5 hover:text-white',
              )}
            >
              <item.icon size={16} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* TTM Live Session */}
      <div className="border-t border-white/10 pt-2">
        <LiveSessionButton />
      </div>

      {/* Profil utilisateur */}
      <div className="px-3 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-[#2E75B6] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {user ? getInitials(user.fullName) : '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-medium truncate">{user?.fullName}</p>
            <p className="text-white/40 text-xs truncate">{user?.department}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2 rounded-md text-white/60 hover:bg-white/5 hover:text-white text-sm w-full transition-colors"
        >
          <LogOut size={16} />
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
