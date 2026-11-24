import { Link, NavLink, Outlet } from 'react-router-dom';
import { Images, LayoutDashboard, LayoutGrid } from 'lucide-react';
import { cn } from '../../utils/cn.js';
import { Logo } from '../common/Logo.jsx';
import { ProfileMenu } from './ProfileMenu.jsx';

const NAV = [
  { to: '/studio', label: 'Studio', Icon: LayoutGrid },
  { to: '/gallery', label: 'Gallery', Icon: Images },
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
];

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col lg:grid lg:grid-cols-[252px_minmax(0,1fr)]">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <aside className="sticky top-0 z-30 hidden h-screen flex-col gap-6 border-r border-line bg-[#060b14]/75 px-[18px] py-6 backdrop-blur-xl lg:flex">
        <Link to="/" aria-label="ThumbForge AI home" className="px-1.5">
          <Logo />
        </Link>

        <nav className="flex flex-col gap-1.5" aria-label="Primary">
          {NAV.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => cn('nav-link', isActive && 'nav-link-active')}>
              <Icon className="size-[18px] shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto border-t border-line pt-4">
          <ProfileMenu placement="up" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-[#060b14]/85 px-4 py-3 backdrop-blur-xl lg:hidden">
          <Link to="/" aria-label="ThumbForge AI home" className="shrink-0">
            <Logo />
          </Link>
          <ProfileMenu placement="down" compact className="ml-auto" />
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 pb-28 pt-6 outline-none sm:px-6 lg:px-10 lg:pb-20 lg:pt-10"
        >
          <Outlet />
        </main>

        <nav
          aria-label="Primary"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-line bg-[#060b14]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
        >
          {NAV.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition',
                  isActive ? 'text-ember-bright' : 'text-muted hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="size-[19px]" aria-hidden="true" />
                  <span>{label}</span>
                  <span className={cn('mt-0.5 h-0.5 w-6 rounded-full', isActive ? 'bg-ember-bright' : 'bg-transparent')} />
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
