import crypto from 'node:crypto';
import { Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';

/** What we use from a verified Google ID token. */
export interface GoogleIdentity {
  /** Google's permanent account ID. */
  sub: string;
  email: string;
  name: string | null;
}

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);
const CLOCK_SKEW_S = 60;
/** Refetch keys at most this often when a token names a key we don't have. */
const MIN_REFETCH_MS = 60_000;

type Jwk = crypto.JsonWebKey & { kid: string };

const b64urlJson = (part: string): any => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

/**
 * Checks Google ID tokens (from "Sign in with Google" on the web and in the app): signed by
 * Google, not expired, issued for one of our client IDs, and with a verified email.
 * Google's public keys are fetched and cached; no extra package needed.
 */
@Injectable()
export class GoogleIdTokenVerifier {
  private readonly logger = new Logger(GoogleIdTokenVerifier.name);
  private keys = new Map<string, crypto.KeyObject>();
  private keysExpireAt = 0;
  private lastFetch = 0;

  /** Our OAuth client IDs (web, Android, iOS), comma-separated in GOOGLE_CLIENT_IDS. */
  get clientIds(): string[] {
    return (process.env.GOOGLE_CLIENT_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  async verify(idToken: string): Promise<GoogleIdentity> {
    const audiences = this.clientIds;
    if (audiences.length === 0) {
      throw new ServiceUnavailableException('Google sign-in is not set up on this server.');
    }

    const parts = typeof idToken === 'string' ? idToken.split('.') : [];
    if (parts.length !== 3) throw this.invalid();

    let header: any;
    let claims: any;
    try {
      header = b64urlJson(parts[0]);
      claims = b64urlJson(parts[1]);
    } catch {
      throw this.invalid();
    }
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw this.invalid();

    const key = await this.keyFor(header.kid);
    const signatureOk = crypto.verify(
      'RSA-SHA256',
      Buffer.from(`${parts[0]}.${parts[1]}`),
      key,
      Buffer.from(parts[2], 'base64url'),
    );
    if (!signatureOk) throw this.invalid();

    const now = Math.floor(Date.now() / 1000);
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (
      !ISSUERS.has(claims.iss)
      || !aud.some((a: unknown) => typeof a === 'string' && audiences.includes(a))
      || typeof claims.exp !== 'number' || claims.exp + CLOCK_SKEW_S < now
      || (typeof claims.iat === 'number' && claims.iat - CLOCK_SKEW_S > now)
      || typeof claims.sub !== 'string' || !claims.sub
    ) {
      throw this.invalid();
    }
    if (typeof claims.email !== 'string' || !claims.email || (claims.email_verified !== true && claims.email_verified !== 'true')) {
      throw new UnauthorizedException('Your Google account has no verified email address.');
    }

    return {
      sub: claims.sub,
      email: claims.email.trim().toLowerCase(),
      name: typeof claims.name === 'string' && claims.name.trim() ? claims.name.trim() : null,
    };
  }

  private invalid() {
    return new UnauthorizedException('Google sign-in failed. Please try again.');
  }

  private async keyFor(kid: string): Promise<crypto.KeyObject> {
    const fresh = Date.now() < this.keysExpireAt;
    if (!fresh || (!this.keys.has(kid) && Date.now() - this.lastFetch > MIN_REFETCH_MS)) {
      await this.fetchKeys();
    }
    const key = this.keys.get(kid);
    if (!key) throw this.invalid();
    return key;
  }

  private async fetchKeys(): Promise<void> {
    this.lastFetch = Date.now();
    let res: Response;
    try {
      res = await fetch(CERTS_URL, { signal: AbortSignal.timeout(5000) });
    } catch (err: any) {
      this.logger.warn(`Could not fetch Google's sign-in keys: ${err.message}`);
      if (this.keys.size > 0) return; // keep using the old ones
      throw new ServiceUnavailableException('Google sign-in is unavailable right now. Please try again.');
    }
    if (!res.ok) {
      this.logger.warn(`Google's sign-in keys answered ${res.status}`);
      if (this.keys.size > 0) return;
      throw new ServiceUnavailableException('Google sign-in is unavailable right now. Please try again.');
    }

    const body = (await res.json()) as { keys?: Jwk[] };
    const keys = new Map<string, crypto.KeyObject>();
    for (const jwk of body.keys ?? []) {
      try {
        keys.set(jwk.kid, crypto.createPublicKey({ key: jwk, format: 'jwk' }));
      } catch { /* skip a key we can't read */ }
    }
    this.keys = keys;
    const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') || '')?.[1]);
    this.keysExpireAt = Date.now() + (Number.isFinite(maxAge) && maxAge > 0 ? maxAge * 1000 : 3_600_000);
  }
}
