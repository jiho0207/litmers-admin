import { z } from 'zod';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const settingsUpdateSchema = z.object({
  projectTypes: z.array(z.string().trim().min(1)).optional(),
  devModes: z.array(z.string().trim().min(1)).optional(),
  tags: z.array(z.string().trim().min(1)).optional(),
  workHoursPerDay: z.coerce.number().int().min(1).max(24).optional(),
  workDaysThisMonth: z.array(z.string().regex(dateRegex, 'Invalid date format (YYYY-MM-DD required)')).optional(),
});

export type SettingsUpdateInput = z.infer<typeof settingsUpdateSchema>;

export const auditLogQuerySchema = z.object({
  entityType: z.string().trim().min(1).max(100).optional(),
  entityId: z.string().trim().min(1).optional(),
  action: z.string().trim().min(1).optional(),
  search: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().positive().max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});
