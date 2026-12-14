import type { APIRoute } from 'astro';
import {
  GOOGLE_CALENDAR_ID,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REFRESH_TOKEN,
  SQUARE_ACCESS_TOKEN,
  SQUARE_WEBHOOK_SIGNATURE_KEY,
  SQUARE_WEBHOOK_URL,
} from 'astro:env/server';
import {
  CANCELLED_STATUSES,
  getCustomer,
  getServiceName,
  verifySquareSignature,
  type SquareBooking,
  type SquareWebhookEvent,
} from '../../../lib/server/square';
import {
  cancelEvent,
  eventIdForBooking,
  getAccessToken,
  insertEvent,
  moveEvent,
} from '../../../lib/server/google-calendar';

// Runs on the Worker for every request; never prerendered.
export const prerender = false;

/** Only bookings for a service with "consultation" in its name get a Meet link. */
const isConsultation = (serviceName: string) => /consultation/i.test(serviceName);

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export const POST: APIRoute = async ({ request }) => {
  if (
    !SQUARE_WEBHOOK_SIGNATURE_KEY ||
    !SQUARE_WEBHOOK_URL ||
    !SQUARE_ACCESS_TOKEN ||
    !GOOGLE_CLIENT_ID ||
    !GOOGLE_CLIENT_SECRET ||
    !GOOGLE_REFRESH_TOKEN
  ) {
    return json(503, { error: 'Video consultations are not configured.' });
  }

  const rawBody = await request.text();
  const valid = await verifySquareSignature({
    signatureKey: SQUARE_WEBHOOK_SIGNATURE_KEY,
    notificationUrl: SQUARE_WEBHOOK_URL,
    rawBody,
    signature: request.headers.get('x-square-hmacsha256-signature'),
  });
  if (!valid) return json(401, { error: 'Invalid signature.' });

  let event: SquareWebhookEvent;
  try {
    event = JSON.parse(rawBody) as SquareWebhookEvent;
  } catch {
    return json(400, { error: 'Invalid JSON.' });
  }

  const booking = event.data?.object?.booking;
  if (!booking || (event.type !== 'booking.created' && event.type !== 'booking.updated')) {
    return json(200, { ignored: true });
  }

  try {
    const result = await handleBooking(event.type, booking);
    return json(200, { result });
  } catch (err) {
    // A 5xx makes Square retry later. Every step is idempotent, so retries are safe.
    console.error('square-webhook', event.event_id, err);
    return json(500, { error: 'Could not update the calendar.' });
  }
};

async function handleBooking(type: string, booking: SquareBooking) {
  const segment = booking.appointment_segments?.[0];
  if (!segment?.service_variation_id) return 'no-service';

  const serviceName = await getServiceName(SQUARE_ACCESS_TOKEN!, segment.service_variation_id);
  if (!isConsultation(serviceName)) return 'not-a-consultation';

  const calendarId = GOOGLE_CALENDAR_ID || 'primary';
  const token = await getAccessToken({
    clientId: GOOGLE_CLIENT_ID!,
    clientSecret: GOOGLE_CLIENT_SECRET!,
    refreshToken: GOOGLE_REFRESH_TOKEN!,
    calendarId,
  });
  const eventId = await eventIdForBooking(booking.id);

  if (CANCELLED_STATUSES.has(booking.status)) {
    await cancelEvent(token, calendarId, eventId);
    return 'cancelled';
  }
  if (booking.status !== 'ACCEPTED' && booking.status !== 'PENDING') return 'skipped-status';

  const start = new Date(booking.start_at);
  const end = new Date(start.getTime() + (segment.duration_minutes ?? 30) * 60_000);

  // A reschedule only moves the existing event, so the customer keeps the same Meet link.
  if (type === 'booking.updated') {
    const moved = await moveEvent(
      token,
      calendarId,
      eventId,
      start.toISOString(),
      end.toISOString(),
    );
    if (moved) return 'moved';
  }

  const customer = booking.customer_id
    ? await getCustomer(SQUARE_ACCESS_TOKEN!, booking.customer_id)
    : { name: '', email: undefined };

  const created = await insertEvent(token, calendarId, {
    eventId,
    requestId: booking.id,
    summary: `Bloom Bitez consultation${customer.name ? ` with ${customer.name}` : ''}`,
    description: [
      'Your free Bloom Bitez cake consultation by video call.',
      'Join with the Google Meet link in this invitation at your booking time.',
      'Have your date, guest count, colours and any gallery design numbers ready.',
      booking.customer_note ? `\nYour notes: ${booking.customer_note}` : '',
      '\nTo reschedule or cancel, use the link in your Square booking confirmation.',
    ]
      .filter(Boolean)
      .join('\n'),
    start: start.toISOString(),
    end: end.toISOString(),
    ...(customer.email && {
      attendee: customer.name
        ? { email: customer.email, displayName: customer.name }
        : { email: customer.email },
    }),
  });
  return created ? 'created' : 'already-exists';
}
