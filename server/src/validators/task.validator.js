import { z } from 'zod';

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(140),
  description: z.string().trim().max(500).optional().default(''),
  subjectId: z.string().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  dueDate: z.string().datetime().nullable().optional(),
  estimatedMinutes: z.coerce.number().int().min(1).max(1440).optional().default(30),
});

export const updateTaskSchema = createTaskSchema.partial().extend({
  status: z.enum(['pending', 'completed']).optional(),
});
