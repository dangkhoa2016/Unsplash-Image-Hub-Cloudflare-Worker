import { describe, it, expect } from 'vitest';
import { formatBytes } from './format';

describe('formatBytes', () => {
  it('returns em-dash for null', () => {
    expect(formatBytes(null)).toBe('—');
  });

  it('returns em-dash for undefined', () => {
    expect(formatBytes(undefined)).toBe('—');
  });

  it('returns em-dash for NaN', () => {
    expect(formatBytes(NaN)).toBe('—');
  });

  it('returns em-dash for Infinity', () => {
    expect(formatBytes(Infinity)).toBe('—');
  });

  it('returns "0 B" for 0', () => {
    expect(formatBytes(0)).toBe('0 B');
  });

  it('returns "1023 B" for 1023', () => {
    expect(formatBytes(1023)).toBe('1023 B');
  });

  it('returns "1.0 KB" for 1024', () => {
    expect(formatBytes(1024)).toBe('1.0 KB');
  });

  it('returns "1.5 KB" for 1536', () => {
    expect(formatBytes(1536)).toBe('1.5 KB');
  });

  it('returns "1.0 MB" for 1048576', () => {
    expect(formatBytes(1048576)).toBe('1.0 MB');
  });

  it('returns "1.0 GB" for 1073741824', () => {
    expect(formatBytes(1073741824)).toBe('1.0 GB');
  });
});
