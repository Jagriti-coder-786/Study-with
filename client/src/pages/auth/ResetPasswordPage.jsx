import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../../layouts/AuthLayout';
import { FormField, Input } from '../../components/ui/FormField';
import { Button } from '../../components/ui/Button';
import { useToastStore } from '../../stores/toastStore';
import { api } from '../../services/api';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);
  const token = searchParams.get('token') || '';

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!token) next.password = 'Reset token is missing from URL';
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}/.test(form.password)) {
      next.password = 'At least 8 chars with uppercase, lowercase, and a number';
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, ...form });
      addToast({ type: 'success', title: 'Password updated', description: 'Please sign in.' });
      navigate('/login', { replace: true });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Reset failed',
        description: err.response?.data?.message || 'Invalid or expired token',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong password for your account.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField label="New password" htmlFor="reset-password" error={errors.password}>
          <Input
            id="reset-password"
            type="password"
            placeholder="At least 8 characters"
            value={form.password}
            error={errors.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </FormField>

        <FormField label="Confirm password" htmlFor="reset-confirm" error={errors.confirmPassword}>
          <Input
            id="reset-confirm"
            type="password"
            placeholder="Re-enter password"
            value={form.confirmPassword}
            error={errors.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          />
        </FormField>

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Updating...' : 'Update password'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted dark:text-ink-darkMuted">
        <Link to="/login" className="font-medium text-sage-600 hover:underline dark:text-sage-300">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
