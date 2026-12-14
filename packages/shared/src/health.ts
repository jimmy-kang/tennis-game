import { z } from 'zod';

/** GET /health 的回應，見 docs/spec/backend.md 的健康檢查 */
export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
