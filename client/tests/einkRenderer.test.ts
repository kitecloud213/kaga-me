import { afterEach, describe, expect, it } from 'vitest';
import { formatSyncTime } from '../src/pixel/einkRenderer';

const originalTz = process.env.TZ;
afterEach(() => {
  if (originalTz === undefined) delete process.env.TZ;
  else process.env.TZ = originalTz;
});

describe('formatSyncTime', () => {
  it('shows local time rather than UTC, including the date change', () => {
    process.env.TZ = 'Asia/Tokyo';
    expect(formatSyncTime('2026-12-17T07:05:00.000Z')).toBe('12-17 16:05');
    expect(formatSyncTime('2026-12-31T15:00:00.000Z')).toBe('01-01 00:00');
  });
});
