import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function useAuthForm(mode) {
  const isLogin = mode === 'login';
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // Only follow in-app paths supplied by ProtectedRoute. Reject absolute URLs
  // and protocol-relative values so the redirect cannot leave the app.
  const requestedRedirect = location.state?.from;
  const redirectTo =
    typeof requestedRedirect === 'string' &&
    requestedRedirect.startsWith('/') &&
    !requestedRedirect.startsWith('//')
      ? requestedRedirect
      : '/studio';

  const setField = (field) => (event) => {
    const { value } = event.target;
    setValues((current) => ({ ...current, [field]: value }));
    setFormError('');

    // Clear the error for the edited field (and confirmation, when editing the
    // password) so stale validation messages disappear as the user corrects them.
    const clear = field === 'password' ? ['password', 'confirmPassword'] : [field];
    setErrors((current) => {
      if (!clear.some((key) => current[key])) return current;
      const next = { ...current };
      for (const key of clear) delete next[key];
      return next;
    });
  };

  async function submit(event) {
    event.preventDefault();
    setFormError('');
    setErrors({});

    const nextErrors = {};
    if (!isLogin && values.name.trim().length < 2) nextErrors.name = 'Tell us what to call you.';
    if (!EMAIL_PATTERN.test(values.email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (isLogin && values.password.length === 0) nextErrors.password = 'Enter your password.';
    if (!isLogin && values.password.length < 8) nextErrors.password = 'Use at least 8 characters.';
    if (!isLogin && values.confirmPassword !== values.password) {
      nextErrors.confirmPassword = 'Both passwords need to match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setBusy(true);

    try {
      if (isLogin) {
        await login({ email: values.email.trim(), password: values.password });
        toast.success('Welcome back to the forge.');
      } else {
        await signup({
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
          confirmPassword: values.confirmPassword,
        });
        toast.success('Your studio is ready.');
      }
      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (Array.isArray(error.details)) {
        const fieldErrors = {};
        for (const detail of error.details) {
          if (detail.field) fieldErrors[detail.field] = detail.message;
        }
        setErrors(fieldErrors);
      }
      setFormError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return { isLogin, values, errors, formError, busy, setField, submit, redirectTo };
}
