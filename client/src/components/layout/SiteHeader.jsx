import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../common/Button.jsx';
import { Logo } from '../common/Logo.jsx';
import { ProfileMenu } from './ProfileMenu.jsx';

const LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#showcase', label: 'Showcase' },
];

export function SiteHeader() {
  const { isAuthenticated, status } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const authed = status === 'ready' && isAuthenticated;

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-4 px-4 sm:px-6">
        <Link to="/" aria-label="ThumbForge AI home" className="shrink-0">
          <Logo />
        </Link>

        <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Sections">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-[13.5px] font-medium text-muted transition hover:bg-white/5 hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2.5 md:flex">
          {authed ? (
            <>
              <Button as={Link} to="/gallery" variant="ghost" size="sm">
                My gallery
              </Button>
              <Button as={Link} to="/studio" size="sm">
                <Sparkles className="size-4" /> Open studio
              </Button>
              <ProfileMenu placement="down" compact />
            </>
          ) : (
            <>
              <Button as={Link} to="/login" variant="ghost" size="sm">
                Sign in
              </Button>
              <Button as={Link} to="/signup" size="sm">
                Get Started
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((current) => !current)}
          className="icon-btn ml-auto md:hidden"
          aria-expanded={menuOpen}
          aria-controls="landing-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        >
          {menuOpen ? <X className="size-[18px]" /> : <Menu className="size-[18px]" />}
        </button>
      </div>

      {menuOpen ? (
        <div id="landing-menu" className="border-t border-line bg-[#0a0a0e] px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-2 py-2.5 text-sm font-medium text-muted-2 transition hover:bg-white/5 hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
            {authed ? (
              <>
                <Button as={Link} to="/studio" className="w-full" onClick={() => setMenuOpen(false)}>
                  Open studio
                </Button>
                <Button as={Link} to="/gallery" variant="ghost" className="w-full" onClick={() => setMenuOpen(false)}>
                  My gallery
                </Button>
                <ProfileMenu placement="up" />
              </>
            ) : (
              <>
                <Button as={Link} to="/signup" className="w-full">
                  Get Started
                </Button>
                <Button as={Link} to="/login" variant="ghost" className="w-full">
                  Sign in
                </Button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
