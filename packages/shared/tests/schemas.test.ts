import { describe, it, expect } from 'vitest';
import { LoginInput, ImageLicense } from '../src/index';

describe('LoginInput', () => {
  it('accepts valid login data', () => {
    const result = LoginInput.parse({ username: 'admin', password: 'password123' });
    expect(result.username).toBe('admin');
  });

  it('rejects short password', () => {
    expect(() => LoginInput.parse({ username: 'admin', password: '123' })).toThrow();
  });
});

describe('ImageLicense', () => {
  it('accepts valid licenses', () => {
    expect(ImageLicense.parse('CC0')).toBe('CC0');
    expect(ImageLicense.parse('CC-BY')).toBe('CC-BY');
  });

  it('rejects invalid license', () => {
    expect(() => ImageLicense.parse('INVALID')).toThrow();
  });
});
