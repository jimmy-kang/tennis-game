import { describe, expect, it } from 'vitest';
import { HealthResponseSchema } from './health';

describe('HealthResponseSchema', () => {
  it('接受 { status: "ok" }', () => {
    expect(HealthResponseSchema.parse({ status: 'ok' })).toEqual({ status: 'ok' });
  });

  it('拒絕其他格式', () => {
    expect(HealthResponseSchema.safeParse({ status: 'down' }).success).toBe(false);
    expect(HealthResponseSchema.safeParse({}).success).toBe(false);
  });
});
