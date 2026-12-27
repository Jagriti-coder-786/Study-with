import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Shield, LogOut, Palette } from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { useThemeStore } from '../../stores/themeStore';
import { useToastStore } from '../../stores/toastStore';
import { Card } from '../../components/ui/Card';
import { FormField, Input } from '../../components/ui/FormField';
import { Button } from '../../components/ui/Button';

export function ProfilePage() {
  const { user, setUser, clearAuth } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    bio: '',
    studyInterests: '',
    institution: '',
    major: '',
    profileVisibility: 'public',
  });

  const [avatarUrl, setAvatarUrl] = useState('');
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });

  useEffect(() => {
    if (user) {
      setProfileForm({
        fullName: user.fullName || '',
        bio: user.bio || '',
        studyInterests: (user.studyInterests || []).join(', '),
        institution: user.education?.institution || '',
        major: user.education?.major || '',
        profileVisibility: user.profileVisibility || 'public',
      });
      setAvatarUrl(user.avatar || '');
    }
  }, [user]);

  const updateProfileMutation = useMutation({
    mutationFn: async (payload) => (await api.patch('/users/me', payload)).data.data.user,
    onSuccess: (updated) => {
      setUser(updated);
      addToast({ type: 'success', title: 'Profile updated' });
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: 'Update failed',
        description: err.response?.data?.message || 'Could not update profile',
      });
    },
  });

  const updateAvatarMutation = useMutation({
    mutationFn: async (avatar) => (await api.patch('/users/me/avatar', { avatar })).data.data.user,
    onSuccess: (updated) => {
      setUser(updated);
      addToast({ type: 'success', title: 'Avatar updated' });
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: 'Avatar update failed',
        description: err.response?.data?.message || 'Invalid avatar URL',
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (payload) => api.patch('/users/me/password', payload),
    onSuccess: () => {
      addToast({
        type: 'success',
        title: 'Password changed',
        description: 'All sessions were signed out. Please sign in again.',
      });
      clearAuth();
      navigate('/login', { replace: true });
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: 'Password change failed',
        description: err.response?.data?.message || 'Check your current password',
      });
    },
  });

  const handleLogoutAll = async () => {
    try {
      await api.post('/auth/logout-all');
      clearAuth();
      addToast({ type: 'info', title: 'Signed out from all devices' });
      navigate('/login', { replace: true });
    } catch {
      addToast({ type: 'error', title: 'Could not sign out from all devices' });
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profile & Settings</h1>
        <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
          Manage your personal details, privacy, and account security.
        </p>
      </div>

      {/* Overview */}
      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user.fullName}
              className="h-14 w-14 rounded-full object-cover border border-border dark:border-border-dark"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sage-600 text-lg font-semibold text-white">
              {user?.fullName?.[0]?.toUpperCase() || 'U'}
            </div>
          )}
          <div>
            <h2 className="text-lg font-semibold">{user?.fullName}</h2>
            <p className="text-sm text-ink-muted dark:text-ink-darkMuted">
              @{user?.username} • {user?.email}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="https://... avatar URL"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            className="w-56"
          />
          <Button
            variant="secondary"
            disabled={updateAvatarMutation.isPending}
            onClick={() => updateAvatarMutation.mutate(avatarUrl)}
          >
            Save Avatar
          </Button>
        </div>
      </Card>

      {/* Theme Switcher */}
      <Card>
        <div className="mb-4 flex items-center gap-2">
          <Palette className="h-4 w-4 text-sage-600" />
          <h2 className="text-base font-semibold">Visual Theme</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setTheme('light');
              updateProfileMutation.mutate({ preferences: { theme: 'light' } });
            }}
            className={`rounded-xl border p-4 text-left transition-all ${
              theme === 'light'
                ? 'border-sage-600 ring-2 ring-sage-500/30'
                : 'border-border dark:border-border-dark'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Cozy Aesthetic</span>
              <span className="h-4 w-4 rounded-full bg-[#F7F1E8] border border-[#8B6F5C]" />
            </div>
            <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">
              Warm cream, soft beige, mocha & sage green.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setTheme('dark');
              updateProfileMutation.mutate({ preferences: { theme: 'dark' } });
            }}
            className={`rounded-xl border p-4 text-left transition-all ${
              theme === 'dark'
                ? 'border-sage-400 ring-2 ring-sage-400/30'
                : 'border-border dark:border-border-dark'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Premium Dark</span>
              <span className="h-4 w-4 rounded-full bg-[#101311] border border-[#A3E4B8]" />
            </div>
            <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">
              Deep charcoal surfaces with mint & sage accents.
            </p>
          </button>
        </div>
      </Card>

      {/* Personal Details & Privacy */}
      <Card>
        <h2 className="mb-4 text-base font-semibold">Personal Details & Privacy</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateProfileMutation.mutate({
              fullName: profileForm.fullName,
              bio: profileForm.bio,
              studyInterests: profileForm.studyInterests
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
              education: {
                institution: profileForm.institution,
                major: profileForm.major,
              },
              profileVisibility: profileForm.profileVisibility,
            });
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full name" htmlFor="prof-name">
              <Input
                id="prof-name"
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
              />
            </FormField>
            <FormField label="Profile visibility" htmlFor="prof-vis">
              <select
                id="prof-vis"
                className="input-base"
                value={profileForm.profileVisibility}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, profileVisibility: e.target.value })
                }
              >
                <option value="public">Public</option>
                <option value="friends">Friends only</option>
                <option value="private">Private</option>
              </select>
            </FormField>
          </div>

          <FormField label="Bio" htmlFor="prof-bio">
            <Input
              id="prof-bio"
              placeholder="What are you studying?"
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
            />
          </FormField>

          <FormField label="Study interests (comma-separated)" htmlFor="prof-interests">
            <Input
              id="prof-interests"
              placeholder="Algorithms, Organic Chemistry, Economics"
              value={profileForm.studyInterests}
              onChange={(e) => setProfileForm({ ...profileForm, studyInterests: e.target.value })}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Institution" htmlFor="prof-inst">
              <Input
                id="prof-inst"
                value={profileForm.institution}
                onChange={(e) => setProfileForm({ ...profileForm, institution: e.target.value })}
              />
            </FormField>
            <FormField label="Major / Field" htmlFor="prof-major">
              <Input
                id="prof-major"
                value={profileForm.major}
                onChange={(e) => setProfileForm({ ...profileForm, major: e.target.value })}
              />
            </FormField>
          </div>

          <Button type="submit" disabled={updateProfileMutation.isPending}>
            {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      </Card>

      {/* Change Password & Sessions */}
      <Card>
        <div className="mb-4 flex items-center gap-2">
          <Shield className="h-4 w-4 text-sage-600" />
          <h2 className="text-base font-semibold">Security & Sessions</h2>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            changePasswordMutation.mutate(pwForm);
          }}
          className="space-y-4"
        >
          <FormField label="Current password" htmlFor="pw-current">
            <Input
              id="pw-current"
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="New password" htmlFor="pw-new">
              <Input
                id="pw-new"
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              />
            </FormField>
            <FormField label="Confirm new password" htmlFor="pw-confirm">
              <Input
                id="pw-confirm"
                type="password"
                value={pwForm.confirmNewPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmNewPassword: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button type="submit" disabled={changePasswordMutation.isPending}>
              {changePasswordMutation.isPending ? 'Updating...' : 'Update Password'}
            </Button>
            <Button type="button" variant="secondary" onClick={handleLogoutAll}>
              <LogOut className="h-4 w-4" />
              Logout from all devices
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
