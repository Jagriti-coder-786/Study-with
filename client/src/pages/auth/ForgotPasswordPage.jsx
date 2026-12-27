import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../layouts/AuthLayout';
import { FormField, Input } from '../../components/ui/FormField';
import { Button } from '../../components/ui/Button';
import { useToastStore } from '../../stores/toastStore';
import { api } from '../../services/api';

export function ForgotPasswordPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      const delivery = res.data?.data?.emailDelivery;
      if (delivery?.devResetUrl) {
        setDevResetUrl(delivery.devResetUrl);
      }
      addToast({
        type: 'info',
        title: 'Reset request processed',
        description: res.data?.data?.message,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Request failed',
        description: err.response?.data?.message || 'Could not process request',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email and we will prepare a reset link."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField label="Email" htmlFor="forgot-email" error={error}>
          <Input
            id="forgot-email"
            type="email"
            placeholder="you@university.edu"
            value={email}
            error={error}
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Sending...' : 'Send reset link'}
        </Button>
      </form>

      {devResetUrl && (
        <div className="mt-4 rounded-xl border border-sage-300 bg-sage-50 p-3 text-xs text-sage-700 dark:border-sage-700 dark:bg-sage-700/20 dark:text-sage-200">
          <p className="font-medium">SMTP not configured (Dev Mode):</p>
          <a href={devResetUrl} className="mt-1 block break-all underline">
            {devResetUrl}
          </a>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-ink-muted dark:text-ink-darkMuted">
        <Link to="/login" className="font-medium text-sage-600 hover:underline dark:text-sage-300">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
