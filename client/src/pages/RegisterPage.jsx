import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';

const EMAIL_RX = /^\S+@\S+\.\S+$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (f) => (e) => {
    setForm((s) => ({ ...s, [f]: e.target.value }));
    setErrors((er) => ({ ...er, [f]: undefined }));
    setServerError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (form.name.trim().length < 2) v.name = 'Name must be at least 2 characters';
    if (!EMAIL_RX.test(form.email.trim())) v.email = 'Enter a valid email address';
    if (form.password.length < 6) v.password = 'Password must be at least 6 characters';
    if (form.confirm !== form.password) v.confirm = 'Passwords do not match';
    setErrors(v);
    if (Object.keys(v).length) return;

    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      toast.success('Account created. Welcome to DevTrack!');
      navigate('/', { replace: true });
    } catch (err) {
      const fieldErrors = err.response?.data?.errors;
      if (Array.isArray(fieldErrors)) setErrors(Object.fromEntries(fieldErrors.map((x) => [x.field, x.message])));
      setServerError(getErrorMessage(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  const field = (id, label, type, autoComplete, placeholder) => (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        className={`input ${errors[id] ? 'input-error' : ''}`}
        value={form[id]}
        onChange={set(id)}
        placeholder={placeholder}
        aria-invalid={Boolean(errors[id])}
      />
      {errors[id] && <p className="mt-1 text-xs text-rose-400">{errors[id]}</p>}
    </div>
  );

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start tracking issues in under a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent hover:text-accent-hover">Sign in</Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {serverError && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-300" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {serverError}
          </div>
        )}
        {field('name', 'Full name', 'text', 'name', 'Ada Lovelace')}
        {field('email', 'Email', 'email', 'email', 'you@company.com')}
        {field('password', 'Password', 'password', 'new-password', 'At least 6 characters')}
        {field('confirm', 'Confirm password', 'password', 'new-password', 'Repeat password')}
        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading && <Spinner className="h-4 w-4" />}
          Create account
        </button>
      </form>
    </AuthLayout>
  );
}
