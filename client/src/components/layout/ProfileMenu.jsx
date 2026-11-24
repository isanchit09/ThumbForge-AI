import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Images, LayoutDashboard, LogOut, LayoutGrid } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext.jsx';
import { initials } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

const ITEMS = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/studio', label: 'Studio', Icon: LayoutGrid },
  { to: '/gallery', label: 'Gallery', Icon: Images },
];

export function ProfileMenu({ placement = 'down', compact = false, className }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    const items = menuRef.current?.querySelectorAll('[role="menuitem"]');
    items?.[0]?.focus();

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function onMenuKeyDown(event) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

    const items = Array.from(menuRef.current?.querySelectorAll('[role="menuitem"]') ?? []);
    if (items.length === 0) return;

    event.preventDefault();
    const index = items.indexOf(document.activeElement);
    const next =
      event.key === 'ArrowDown'
        ? items[(index + 1) % items.length]
        : items[(index - 1 + items.length) % items.length];
    next.focus();
  }

  async function handleLogout() {
    setOpen(false);
    try {
      await logout();
      navigate('/', { replace: true });
      toast.success('You are signed out.');
    } catch {
      toast.error('Could not sign out. Please try again.');
    }
  }

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Account menu for ${user?.name ?? 'your account'}`}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-xl border border-line bg-white/[0.03] px-2.5 py-2 text-left transition hover:border-line-strong hover:bg-white/[0.06]',
          compact && 'w-auto',
        )}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#3b82f6] to-[#1d4ed8] text-[11px] font-bold text-white">
          {initials(user?.name)}
        </span>
        {compact ? null : (
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <strong className="truncate text-[13px] font-semibold">{user?.name}</strong>
            <small className="truncate text-[11px] text-muted">{user?.email}</small>
          </span>
        )}
        <ChevronDown
          className={cn('size-4 shrink-0 text-muted transition', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Account"
          onKeyDown={onMenuKeyDown}
          className={cn(
            'animate-fade-in absolute z-50 w-60 overflow-hidden rounded-xl border border-line-strong bg-[#0a1120] p-1.5 shadow-[0_30px_60px_-24px_rgba(0,0,0,1)]',
            placement === 'up' ? 'bottom-full left-0 mb-2' : 'right-0 top-full mt-2',
          )}
        >
          <div className="border-b border-line px-2.5 pb-2 pt-1.5">
            <p className="truncate text-[12.5px] font-semibold">{user?.name}</p>
            <p className="truncate text-[11px] text-muted">{user?.email}</p>
          </div>

          <div className="flex flex-col py-1">
            {ITEMS.map(({ to, label, Icon }) => (
              <Link
                key={to}
                to={to}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-muted-2 transition hover:bg-white/[0.06] hover:text-white"
              >
                <Icon className="size-4 text-muted" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </div>

          <div className="border-t border-line pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-[#ff9a9d] transition hover:bg-danger/10"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
