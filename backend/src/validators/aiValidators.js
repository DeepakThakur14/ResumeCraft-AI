import { z } from 'zod';

export const aiSummarySchema = z.object({
  resume: z.record(z.any()),
});

export const aiImproveProjectSchema = z.object({
  project: z.object({
    projectName: z.string().max(200).optional().default(''),
    projectRole: z.string().max(140).optional().default(''),
    technologiesUsed: z.string().max(300).optional().default(''),
    projectDescription: z.string().max(5000).optional().default(''),
  }),
  targetRole: z.string().max(140).optional().default(''),
});

export const aiTextSchema = z.object({
  text: z.string().trim().min(1, 'Text is required').max(6000),
  context: z.string().max(60).optional().default('experience'),
});

export const aiAtsSchema = z.object({
  resume: z.record(z.any()),
  targetRole: z.string().max(160).optional().default(''),
  jobDescription: z.string().max(8000).optional().default(''),
});
