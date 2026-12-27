import { z } from 'zod';

export const createSubjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required').max(80),
  description: z.string().trim().max(300).optional().default(''),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code')
    .optional()
    .default('#538262'),
  targetMinutes: z.coerce.number().int().min(0).max(60000).optional().default(0),
});

export const updateSubjectSchema = createSubjectSchema.partial().extend({
  archived: z.boolean().optional(),
});
