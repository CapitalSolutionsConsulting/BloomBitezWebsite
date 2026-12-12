const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

interface TurnstileResult {
  success: boolean;
  'error-codes'?: string[];
  hostname?: string;
}

/** Server-side Turnstile verification. Never trust the client widget alone. */
export async function verifyTurnstile(token: string, secret: string, ip?: string | null) {
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  body.append('idempotency_key', crypto.randomUUID());

  const res = await fetch(VERIFY_URL, { method: 'POST', body });
  if (!res.ok)
    return { success: false, 'error-codes': [`http-${res.status}`] } satisfies TurnstileResult;
  return (await res.json()) as TurnstileResult;
}
