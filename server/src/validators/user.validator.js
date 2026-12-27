import { z } from 'zod';

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(300).optional(),
  studyInterests: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  education: z
    .object({
      institution: z.string().trim().max(120).optional(),
      major: z.string().trim().max(120).optional(),
      graduationYear: z.coerce.number().int().min(1950).max(2100).optional(),
    })
    .optional(),
  preferences: z
    .object({
      theme: z.enum(['light', 'dark']).optional(),
      emailNotifications: z.boolean().optional(),
    })
    .optional(),
  profileVisibility: z.enum(['public', 'friends', 'private']).optional(),
});

export const updateAvatarSchema = z.object({
  avatar: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) =>
        val === '' ||
        val.startsWith('https://') ||
        val.startsWith('http://') ||
        val.startsWith('data:image/'),
      'Avatar must be a valid image URL or data URI'
    ),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128)
      .regex(/[A-Z]/, 'Must contain an uppercase letter')
      .regex(/[a-z]/, 'Must contain a lowercase letter')
      .regex(/[0-9]/, 'Must contain a number'),
    confirmNewPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'Passwords do not match',
    path: ['confirmNewPassword'],
  });
