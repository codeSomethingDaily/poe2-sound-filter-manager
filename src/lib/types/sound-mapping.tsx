import { z } from "zod";

export const soundMappingSchema = z.object({
  key: z.string(),
  label: z.string(),
  description: z.string(),
  soundFileName: z.string().nullable(),
});

export type SoundMapping = z.infer<typeof soundMappingSchema>;
