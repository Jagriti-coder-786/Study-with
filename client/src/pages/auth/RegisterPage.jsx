import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../layouts/AuthLayout';
import { FormField, Input } from '../../components/ui/FormField';
import { Button } from '../../components/ui/Button';
import { useToastStore } from '../../stores/toastStore';
import { useAuthStore } from '../../stores/authStore';
import { api } from '../../services/api';

export function RegisterPage() {
  const addToast = useToastStore((s) => s.addToast);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters';
    }
    if (!/^[a-z0-9_]{3,30}$/.test(form.username.trim().toLowerCase())) {
      next.username = 'Username must be 3-30 characters (letters, numbers, underscores)';
    }
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email';
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}/.test(form.password)) {
      next.password = 'At least 8 chars with uppercase, lowercase, and a number';
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match';
    }
    if (!form.acceptTerms) {
      next.acceptTerms = 'You must accept the terms of service';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await api.post('/auth/register', {
        ...form,
        username: form.username.trim().toLowerCase(),
      });
      setAuth(res.data.data);
      addToast({ type: 'success', title: 'Account created!' });
      navigate('/app/dashboard', { replace: true });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Registration failed',
        description: err.response?.data?.message || 'Could not create account',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start building a consistent study routine.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField label="Full name" htmlFor="reg-name" error={errors.fullName}>
          <Input
            id="reg-name"
            type="text"
            placeholder="Alex Rivera"
            value={form.fullName}
            error={errors.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
        </FormField>

        <FormField label="Username" htmlFor="reg-username" error={errors.username}>
          <Input
            id="reg-username"
            type="text"
            placeholder="alex_rivera"
            value={form.username}
            error={errors.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
        </FormField>

        <FormField label="Email" htmlFor="reg-email" error={errors.email}>
          <Input
            id="reg-email"
            type="email"
            placeholder="you@university.edu"
            value={form.email}
            error={errors.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </FormField>

        <FormField label="Password" htmlFor="reg-password" error={errors.password}>
          <Input
            id="reg-password"
            type="password"
            placeholder="At least 8 characters"
            value={form.password}
            error={errors.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </FormField>

        <FormField label="Confirm password" htmlFor="reg-confirm" error={errors.confirmPassword}>
          <Input
            id="reg-confirm"
            type="password"
            placeholder="Re-enter password"
            value={form.confirmPassword}
            error={errors.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          />
        </FormField>

        <div>
          <label className="flex items-start gap-2.5 text-xs text-ink-muted dark:text-ink-darkMuted">
            <input
              type="checkbox"
              checked={form.acceptTerms}
              onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
              className="mt-0.5 rounded border-border text-sage-600 focus:ring-sage-500"
            />
            <span>I agree to the Study With Me Terms of Service and Privacy Policy.</span>
          </label>
          {errors.acceptTerms && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.acceptTerms}
            </p>
          )}
        </div>

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Creating account...' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted dark:text-ink-darkMuted">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-sage-600 hover:underline dark:text-sage-300">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
