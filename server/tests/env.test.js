import { describe, it, expect } from 'vitest';
import { validateEnv } from '../src/config/env.js';

describe('Production Environment Validation', () => {
  it('allows development defaults', () => {
    const res = validateEnv({ NODE_ENV: 'development' });
    expect(res.NODE_ENV).toBe('development');
    expect(res.PORT).toBe(5000);
  });

  it('rejects missing MONGODB_URI in production', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: 'a'.repeat(32),
        JWT_REFRESH_SECRET: 'b'.repeat(32),
        CLIENT_URL: 'https://studywithme.vercel.app',
      })
    ).toThrow(/MONGODB_URI/);
  });

  it('rejects weak or fallback JWT secrets in production', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/db',
        JWT_ACCESS_SECRET: 'short',
        JWT_REFRESH_SECRET: 'dev_refresh_secret_change_me_in_prod',
        CLIENT_URL: 'https://studywithme.vercel.app',
      })
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('accepts valid production configuration', () => {
    const res = validateEnv({
      NODE_ENV: 'production',
      MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/db',
      JWT_ACCESS_SECRET: 'a'.repeat(32),
      JWT_REFRESH_SECRET: 'b'.repeat(32),
      CLIENT_URL: 'https://studywithme.vercel.app',
    });
    expect(res.NODE_ENV).toBe('production');
  });
});
