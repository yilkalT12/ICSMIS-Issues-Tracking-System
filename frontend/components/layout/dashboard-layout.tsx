'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Header } from './header';
import { useAuth } from '@/lib/auth-context';
import {
  LayoutDashboard,
  FileText,
  Users,
  Building2,
  Settings,
  Menu,
  X,
  ClipboardList,
  Monitor,
  BarChart3,
} from 'lucide-react';

const allNavigation = [
  { name: 'Issues', href: '/issues', icon: FileText, roles: ['SYSTEM_ADMIN', 'PROJECT_MANAGER', 'TRACKING_OFFICER', 'DEVELOPER_TEAM', 'INSTITUTION_USER', 'INSTITUTION_HEAD'] },
  { name: 'Assignments', href: '/assignments', icon: ClipboardList, roles: ['SYSTEM_ADMIN', 'PROJECT_MANAGER', 'TRACKING_OFFICER', 'DEVELOPER_TEAM'] },
  { name: 'Performance', href: '/performance', icon: BarChart3, roles: ['SYSTEM_ADMIN', 'PROJECT_MANAGER', 'COMMISSIONER'] },
  { name: 'Users', href: '/users', icon: Users, roles: ['SYSTEM_ADMIN'] },
  { name: 'Institutions', href: '/institutions', icon: Building2, roles: ['SYSTEM_ADMIN'] },
  { name: 'Systems', href: '/systems', icon: Monitor, roles: ['SYSTEM_ADMIN', 'PROJECT_MANAGER'] },
  { name: 'Reports', href: '/reports', icon: FileText, roles: ['SYSTEM_ADMIN', 'COMMISSIONER'] },
  { name: 'Settings', href: '/settings', icon: Settings, roles: ['SYSTEM_ADMIN'] },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();

  const navigation = allNavigation.filter(item => 
    user && item.roles.includes(user.role)
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar */}
      <div className={cn(
        'fixed inset-0 z-50 lg:hidden',
        sidebarOpen ? 'block' : 'hidden'
      )}>
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
        <div className="fixed inset-y-0 left-0 flex w-64 flex-col bg-gradient-to-b from-blue-50 to-white">
          <div className="flex h-16 items-center justify-between px-4 border-b border-blue-100">
            <Link href="/dashboard" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <LayoutDashboard className="h-6 w-6 text-blue-600" />
              <span className="text-xl font-bold text-blue-900">Dashboard</span>
            </Link>
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)}>
              <X className="h-5 w-5" />
            </Button>
          </div>
          <nav className="flex-1 space-y-1 px-2 py-4">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-700 hover:bg-blue-100 hover:text-blue-900'
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        <div className="flex flex-col flex-grow bg-gradient-to-b from-blue-50 to-white border-r border-blue-100">
          <div className="flex h-16 items-center px-4 border-b border-blue-100">
            <Link href="/dashboard" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <LayoutDashboard className="h-6 w-6 text-blue-600" />
              <span className="text-xl font-bold text-blue-900">Dashboard</span>
            </Link>
          </div>
          <nav className="flex-1 space-y-1 px-2 py-4">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-700 hover:bg-blue-100 hover:text-blue-900'
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        <Header onMenuClick={() => setSidebarOpen(true)} />

        {/* Page content */}
        <main className="p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
