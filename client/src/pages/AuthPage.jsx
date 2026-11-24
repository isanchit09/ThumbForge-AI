import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthForm } from '../hooks/useAuthForm.js';
import { AuthBrandPanel } from '../components/layout/AuthBrandPanel.jsx';
import { Button } from '../components/common/Button.jsx';
import { Field, Input } from '../components/common/Field.jsx';
import { Logo } from '../components/common/Logo.jsx';

export function AuthPage({ mode }) {
  const { user } = useAuth();
  const { isLogin, values, errors, formError, busy, setField, submit, redirectTo } = useAuthForm(mode);
  const [showPassword, setShowPassword] = useState(false);

  if (user) return <Navigate to={redirectTo} replace />;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <AuthBrandPanel />

      <section className="grid place-items-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-[430px]">
          <div className="mb-6 flex justify-center lg:hidden">
            <Logo />
          </div>

          <div className="surface flex flex-col gap-5 p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-[13px] border border-ember/25 bg-ember/10 text-ember">
                <Sparkles className="size-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[22px]">{isLogin ? 'Sign in to your studio' : 'Create your studio'}</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  {isLogin
                    ? 'Pick up where you left off — your gallery is waiting.'
                    : 'Free to start. Your first thumbnail is a prompt away.'}
                </p>
              </div>
            </div>

            <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
              {!isLogin ? (
                <Field label="Name" htmlFor="name" error={errors.name}>
                  <Input
                    id="name"
                    value={values.name}
                    autoComplete="name"
                    placeholder="Alex Rivera"
                    invalid={Boolean(errors.name)}
                    onChange={setField('name')}
                  />
                </Field>
              ) : null}

              <Field label="Email" htmlFor="email" error={errors.email}>
                <Input
                  id="email"
                  type="email"
                  value={values.email}
                  autoComplete="email"
                  placeholder="you@channel.com"
                  invalid={Boolean(errors.email)}
                  onChange={setField('email')}
                />
              </Field>

              <Field label="Password" htmlFor="password" error={errors.password}>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={values.password}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    placeholder={isLogin ? 'Your password' : 'At least 8 characters'}
                    invalid={Boolean(errors.password)}
                    className="pr-11"
                    onChange={setField('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted transition hover:bg-white/5 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </Field>

              {!isLogin ? (
                <Field label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword}>
                  <Input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={values.confirmPassword}
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    invalid={Boolean(errors.confirmPassword)}
                    onChange={setField('confirmPassword')}
                  />
                </Field>
              ) : null}

              {formError ? (
                <p
                  className="rounded-xl border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-[13px] text-[#ffb4b6]"
                  role="alert"
                >
                  {formError}
                </p>
              ) : null}

              <Button type="submit" size="lg" loading={busy} className="w-full">
                {busy ? 'One moment…' : isLogin ? 'Sign in' : 'Create account'}
              </Button>
            </form>

            <p className="text-center text-[13px] text-muted">
              {isLogin ? (
                <>
                  New to ThumbForge?{' '}
                  <Link to="/signup" className="font-semibold text-ember-bright hover:text-[#93c5fd]">
                    Create an account
                  </Link>
                </>
              ) : (
                <>
                  Already forging?{' '}
                  <Link to="/login" className="font-semibold text-ember-bright hover:text-[#93c5fd]">
                    Sign in
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
