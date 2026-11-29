import * as React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  Compass,
  LayoutDashboard,
  LogIn,
  Menu,
  Moon,
  PlusCircle,
  Settings,
  Shield,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/app/providers/theme-context';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { HybridAIStatusPill } from '@/components/shared/HybridAIStatusPill';
import { useAuth } from '@/features/auth/auth-context';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/decisions/new', label: 'New Simulation', icon: <PlusCircle className="h-4 w-4" /> },
  { to: '/profile', label: 'Decision DNA', icon: <UserCheck className="h-4 w-4" /> },
  { to: '/diagnostics', label: 'Hybrid AI', icon: <Activity className="h-4 w-4" /> },
  { to: '/settings', label: 'Privacy & Settings', icon: <Settings className="h-4 w-4" /> },
];

export interface AppShellProps {
  statusSlot?: React.ReactNode;
  userSlot?: React.ReactNode;
}

export function AppShell({ statusSlot, userSlot }: AppShellProps) {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const defaultUserSlot = user ? (
    <Link to={user.isDemo ? '/auth' : '/settings'}>
      <Badge tone={user.isDemo ? 'amber' : 'violet'}>
        {user.isDemo ? 'Demo Mode' : user.displayName || user.email || 'Signed In'}
      </Badge>
    </Link>
  ) : (
    <Link to="/auth">
      <Button variant="ghost" size="sm">
        <LogIn className="h-4 w-4" />
        Sign in
      </Button>
    </Link>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-bg-elevated focus:px-3 focus:py-2 focus:text-sm focus:text-text-primary focus:border focus:border-accent-blue"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-border-subtle glass-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 text-text-primary hover:opacity-90 transition-opacity">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-accent-blue/25 to-accent-violet/30 border border-border-strong">
                <Compass className="h-4 w-4 text-accent-blue" />
              </div>
              <span className="text-base font-semibold tracking-tight">Doppelgänger</span>
            </Link>

            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-bg-surface text-text-primary border border-border-subtle'
                        : 'text-text-muted hover:text-text-primary hover:bg-bg-surface/60',
                    )
                  }
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {statusSlot ?? <HybridAIStatusPill />}
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="h-9 w-9 p-0"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <div className="hidden sm:flex items-center">{userSlot ?? defaultUserSlot}</div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="md:hidden h-9 w-9 p-0"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-border-subtle bg-bg-elevated px-4 py-3 md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium',
                      isActive ? 'bg-bg-surface text-text-primary' : 'text-text-muted hover:text-text-primary',
                    )
                  }
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
              {(userSlot ?? defaultUserSlot) && (
                <div className="pt-2 border-t border-border-subtle mt-1">
                  {userSlot ?? defaultUserSlot}
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border-subtle bg-bg-elevated/50 py-6 text-xs text-text-muted">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Shield className="h-3.5 w-3.5 text-accent-emerald" />
            <span>
              Doppelgänger explores hypothetical possibilities — never predictions or professional advice.
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/diagnostics" className="hover:text-text-primary transition-colors">
              Hybrid AI Diagnostics
            </Link>
            <Link to="/demo" className="hover:text-text-primary transition-colors">
              Sample Demo
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
