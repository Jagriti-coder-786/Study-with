import { z } from 'zod';

export const createGoalSchema = z.object({
  goalType: z.enum(['daily', 'weekly', 'subject']).optional().default('daily'),
  subjectId: z.string().nullable().optional().default(null),
  timezone: z.string().min(1).max(64).optional().default('UTC'),
  dailyTargetMinutes: z.coerce.number().int().min(5).max(5000),
  targetDate: z.string().datetime().optional(),
});

export const updateGoalSchema = z.object({
  dailyTargetMinutes: z.coerce.number().int().min(5).max(5000),
});
