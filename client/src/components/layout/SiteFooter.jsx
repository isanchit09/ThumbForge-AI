import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Logo } from '../common/Logo.jsx';

export function SiteFooter() {
  const { isAuthenticated, status } = useAuth();
  const authed = status === 'ready' && isAuthenticated;
  const studioHref = authed ? '/studio' : '/signup';

  return (
    <footer className="border-t border-line bg-[#050810]/70">
      <div className="mx-auto grid max-w-[1180px] gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-[36ch] text-[13px] leading-relaxed text-muted">
            An AI thumbnail studio for creators. Describe the hook, pick a look, and publish a cover
            that earns the click.
          </p>
        </div>

        <nav className="flex flex-col gap-2.5" aria-label="Product">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Product</h3>
          <Link to={studioHref} className="w-fit text-[13px] text-muted-2 transition hover:text-white">
            Thumbnail studio
          </Link>
          <Link
            to={authed ? '/gallery' : '/login'}
            className="w-fit text-[13px] text-muted-2 transition hover:text-white"
          >
            Gallery
          </Link>
          <Link
            to={authed ? '/dashboard' : '/signup'}
            className="w-fit text-[13px] text-muted-2 transition hover:text-white"
          >
            Dashboard
          </Link>
        </nav>

        <nav className="flex flex-col gap-2.5" aria-label="Get started">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            Get started
          </h3>
          <Link to="/signup" className="w-fit text-[13px] text-muted-2 transition hover:text-white">
            Create an account
          </Link>
          <Link to="/login" className="w-fit text-[13px] text-muted-2 transition hover:text-white">
            Sign in
          </Link>
          <a href="#features" className="w-fit text-[13px] text-muted-2 transition hover:text-white">
            Features
          </a>
        </nav>
      </div>

      <div className="border-t border-line px-4 py-5 sm:px-6">
        <p className="mx-auto max-w-[1180px] text-[11.5px] leading-relaxed text-muted">
          © {new Date().getFullYear()} ThumbForge AI. Powered by Gemini image generation. Not
          affiliated with YouTube or Google. AI-rendered text can occasionally need a second pass.
        </p>
      </div>
    </footer>
  );
}
