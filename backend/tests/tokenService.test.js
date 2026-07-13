process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/temple_footwear_test';

const tokenService = require('../src/services/tokenService');

describe('tokenService', () => {
  test('generateToken produces a sufficiently long, unique, unpredictable token', () => {
    const a = tokenService.generateToken();
    const b = tokenService.generateToken();
    expect(a).not.toEqual(b);
    // 32 random bytes base64url-encoded is at least 43 chars
    expect(a.length).toBeGreaterThanOrEqual(40);
    // Must not contain any obviously structured/sequential pattern
    expect(a).not.toMatch(/^0+$/);
  });

  test('generateSlipCode produces a short, human-writable, unique code', () => {
    const a = tokenService.generateSlipCode();
    const b = tokenService.generateSlipCode();
    expect(a).not.toEqual(b);
    expect(a).toMatch(/^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
  });

  test('hash is deterministic and one-way (SHA-256 hex)', () => {
    const token = tokenService.generateToken();
    const h1 = tokenService.hash(token);
    const h2 = tokenService.hash(token);
    expect(h1).toEqual(h2);
    expect(h1).toMatch(/^[a-f0-9]{64}$/);
    expect(h1).not.toEqual(token);
  });

  test('different tokens never collide in a large sample', () => {
    const seen = new Set();
    for (let i = 0; i < 5000; i += 1) {
      seen.add(tokenService.generateToken());
    }
    expect(seen.size).toBe(5000);
  });
});
