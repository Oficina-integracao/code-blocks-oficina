import { z } from "zod";

export const projectIdSchema = z.string().uuid();
export const projectSummarySchema = z.object({
  id: projectIdSchema,
  title: z.string().trim().min(1).max(100),
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export const projectDocumentSchema = projectSummarySchema.extend({
  workspace_state: z.record(z.unknown()),
  generated_code: z.string(),
});
export const projectListSchema = z.object({ projects: z.array(projectSummarySchema) });
export const createdProjectSchema = projectSummarySchema.pick({
  id: true,
  title: true,
  created_at: true,
});
export const updatedProjectSchema = projectSummarySchema.pick({ id: true, updated_at: true });
export const deletedProjectSchema = z.object({ success: z.literal(true) });
