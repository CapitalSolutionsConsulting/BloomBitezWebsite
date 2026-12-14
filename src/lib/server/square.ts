/**
 * Minimal Square API helpers for the consultation webhook.
 * Uses fetch and WebCrypto only, so no Square SDK is needed on the Worker.
 */

const SQUARE_API = 'https://connect.squareup.com/v2';
const SQUARE_VERSION = '2025-01-23';

export interface SquareBooking {
  id: string;
  status: string;
  start_at: string;
  customer_id?: string;
  customer_note?: string;
  appointment_segments?: { duration_minutes?: number; service_variation_id?: string }[];
}

export interface SquareWebhookEvent {
  type: string;
  event_id: string;
  data?: { object?: { booking?: SquareBooking } };
}

const encoder = new TextEncoder();

/** Constant-time comparison of two strings. */
function safeEqual(a: string, b: string) {
  const x = encoder.encode(a);
  const y = encoder.encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!;
  return diff === 0;
}

/**
 * Square signs base64(HMAC-SHA256(signatureKey, notificationUrl + rawBody)).
 * notificationUrl must match the URL registered in the Square webhook subscription exactly.
 */
export async function verifySquareSignature(opts: {
  signatureKey: string;
  notificationUrl: string;
  rawBody: string;
  signature: string | null;
}) {
  if (!opts.signature) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(opts.signatureKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(opts.notificationUrl + opts.rawBody),
  );
  const expected = btoa(String.fromCharCode(...new Uint8Array(mac)));
  return safeEqual(expected, opts.signature);
}

async function squareGet<T>(token: string, path: string): Promise<T> {
  const res = await fetch(`${SQUARE_API}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Square-Version': SQUARE_VERSION,
      Accept: 'application/json',
    },
  });
  if (!res.ok) throw new Error(`Square ${path}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** Returns the service (item) name for a service variation, for example "Cake consultation (free video call)". */
export async function getServiceName(token: string, variationId: string) {
  const data = await squareGet<{
    related_objects?: { type: string; item_data?: { name?: string } }[];
  }>(token, `/catalog/object/${encodeURIComponent(variationId)}?include_related_objects=true`);
  return data.related_objects?.find((o) => o.type === 'ITEM')?.item_data?.name ?? '';
}

export async function getCustomer(token: string, customerId: string) {
  const data = await squareGet<{
    customer?: { given_name?: string; family_name?: string; email_address?: string };
  }>(token, `/customers/${encodeURIComponent(customerId)}`);
  const c = data.customer ?? {};
  return {
    name: [c.given_name, c.family_name].filter(Boolean).join(' '),
    email: c.email_address,
  };
}

export const CANCELLED_STATUSES = new Set([
  'CANCELLED_BY_CUSTOMER',
  'CANCELLED_BY_SELLER',
  'DECLINED',
  'NO_SHOW',
]);
