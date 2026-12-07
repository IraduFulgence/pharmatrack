import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import crypto from 'node:crypto';
import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { GoogleIdTokenVerifier } from './google-id-token.js';

// A key pair standing in for Google's: the public half is served as Google's JWKS.
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const KID = 'test-kid';
const CLIENT_ID = 'web-client.apps.googleusercontent.com';

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const sign = (claims: Record<string, unknown>, header: Record<string, unknown> = { alg: 'RS256', kid: KID, typ: 'JWT' }, key = privateKey) => {
  const data = `${b64(header)}.${b64(claims)}`;
  return `${data}.${crypto.sign('RSA-SHA256', Buffer.from(data), key).toString('base64url')}`;
};
const now = () => Math.floor(Date.now() / 1000);
const goodClaims = (extra: Record<string, unknown> = {}) => ({
  iss: 'https://accounts.google.com', aud: CLIENT_ID, sub: '1100223344', email: 'Aline@Gmail.com',
  email_verified: true, name: 'Aline Uwase', iat: now() - 10, exp: now() + 3600, ...extra,
});

describe('GoogleIdTokenVerifier', () => {
  let verifier: GoogleIdTokenVerifier;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    process.env.GOOGLE_CLIENT_IDS = `${CLIENT_ID}, android-client.apps.googleusercontent.com`;
    const jwk = { ...publicKey.export({ format: 'jwk' }), kid: KID, alg: 'RS256', use: 'sig' };
    fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ keys: [jwk] }), {
      headers: { 'cache-control': 'public, max-age=20000' },
    }));
    vi.stubGlobal('fetch', fetchMock);
    verifier = new GoogleIdTokenVerifier();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.GOOGLE_CLIENT_IDS;
  });

  it('accepts a valid token and returns the account', async () => {
    await expect(verifier.verify(sign(goodClaims()))).resolves.toEqual({
      sub: '1100223344', email: 'aline@gmail.com', name: 'Aline Uwase',
    });
  });

  it('accepts tokens for any of our client IDs (web, Android, iOS)', async () => {
    await expect(verifier.verify(sign(goodClaims({ aud: 'android-client.apps.googleusercontent.com' })))).resolves.toBeTruthy();
  });

  it('caches Google keys between sign-ins', async () => {
    await verifier.verify(sign(goodClaims()));
    await verifier.verify(sign(goodClaims()));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['another app\'s client ID', goodClaims({ aud: 'someone-else.apps.googleusercontent.com' })],
    ['an expired token', goodClaims({ exp: now() - 3600 })],
    ['a different issuer', goodClaims({ iss: 'https://evil.example.com' })],
    ['no subject', goodClaims({ sub: '' })],
  ])('rejects %s', async (_label, claims) => {
    await expect(verifier.verify(sign(claims))).rejects.toThrow(UnauthorizedException);
  });

  it('rejects an unverified email', async () => {
    await expect(verifier.verify(sign(goodClaims({ email_verified: false })))).rejects.toThrow(/verified email/);
  });

  it('rejects a token signed with another key', async () => {
    const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
    await expect(verifier.verify(sign(goodClaims(), undefined, other))).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a tampered token', async () => {
    const [h, , s] = sign(goodClaims()).split('.');
    const forged = `${h}.${b64(goodClaims({ sub: 'someone-else' }))}.${s}`;
    await expect(verifier.verify(forged)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects "alg: none" and garbage', async () => {
    const unsigned = `${b64({ alg: 'none', kid: KID })}.${b64(goodClaims())}.`;
    await expect(verifier.verify(unsigned)).rejects.toThrow(UnauthorizedException);
    await expect(verifier.verify('not-a-token')).rejects.toThrow(UnauthorizedException);
  });

  it('says Google sign-in is not set up when GOOGLE_CLIENT_IDS is empty', async () => {
    delete process.env.GOOGLE_CLIENT_IDS;
    await expect(verifier.verify(sign(goodClaims()))).rejects.toThrow(ServiceUnavailableException);
  });
});
