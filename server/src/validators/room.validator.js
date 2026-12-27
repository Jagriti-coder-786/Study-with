import { z } from 'zod';

export const createRoomSchema = z.object({
  name: z.string().trim().min(2, 'Room name must be at least 2 characters').max(80),
  description: z.string().trim().max(300).optional().default(''),
  subjectId: z.string().nullable().optional().default(null),
  visibility: z.enum(['public', 'private']).optional().default('public'),
  password: z.string().min(4).max(64).optional(),
  maxParticipants: z.coerce.number().int().min(2).max(100).optional().default(20),
  roomGoal: z.string().trim().max(200).optional().default(''),
});

export const updateRoomSchema = createRoomSchema.partial();

export const joinRoomSchema = z.object({
  password: z.string().optional(),
});

export const createInvitationSchema = z.object({
  expiresInHours: z.coerce.number().int().min(1).max(168).optional().default(24),
  maxUses: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export const joinByInvitationSchema = z.object({
  code: z.string().trim().min(4, 'Invitation code is required'),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(['moderator', 'member']),
});

export const startRoomTimerSchema = z.object({
  sessionType: z.enum(['focus', 'break']).optional().default('focus'),
  plannedDurationSeconds: z.coerce.number().int().min(60).max(10800).optional().default(1500),
});
