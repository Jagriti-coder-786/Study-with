import { z } from 'zod';

export const startSessionSchema = z.object({
  timerMode: z.enum(['pomodoro', 'custom', 'stopwatch', 'short_break', 'long_break']).default('pomodoro'),
  plannedDurationSeconds: z.coerce.number().int().min(0).max(28800).optional(),
  subjectId: z.string().nullable().optional(),
  taskId: z.string().nullable().optional(),
  notes: z.string().trim().max(500).optional().default(''),
});

export const completeSessionSchema = z.object({
  notes: z.string().trim().max(500).optional(),
});
