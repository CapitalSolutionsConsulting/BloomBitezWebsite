/**
 * Google Calendar helpers: create, move or remove a consultation event with its own Google Meet link.
 * Authenticates with the owner's OAuth refresh token (scope: calendar.events.owned).
 */

const CAL_API = 'https://www.googleapis.com/calendar/v3';

export interface GoogleCreds {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  calendarId: string;
}

export async function getAccessToken(creds: GoogleCreds) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      refresh_token: creds.refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) throw new Error(`Google token: HTTP ${res.status}`);
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

/**
 * Google event ids may only use a-v and 0-9. A hex SHA-256 of the booking id fits,
 * and gives each booking one stable event, so Square's retries never create duplicates.
 */
export async function eventIdForBooking(bookingId: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bookingId));
  const hex = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `bb${hex.slice(0, 40)}`;
}

const eventUrl = (calendarId: string, eventId?: string) =>
  `${CAL_API}/calendars/${encodeURIComponent(calendarId)}/events${eventId ? `/${eventId}` : ''}`;

export interface ConsultationEvent {
  eventId: string;
  requestId: string;
  summary: string;
  description: string;
  start: string;
  end: string;
  attendee?: { email: string; displayName?: string };
}

/** Creates the event with a new Meet link and emails the invite. Returns false if it already exists. */
export async function insertEvent(token: string, calendarId: string, ev: ConsultationEvent) {
  const url = `${eventUrl(calendarId)}?conferenceDataVersion=1&sendUpdates=all`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: ev.eventId,
      summary: ev.summary,
      description: ev.description,
      start: { dateTime: ev.start },
      end: { dateTime: ev.end },
      attendees: ev.attendee ? [ev.attendee] : [],
      conferenceData: {
        createRequest: {
          requestId: ev.requestId,
          conferenceSolutionKey: { type: 'hangoutsMeet' },
        },
      },
      reminders: { useDefault: true },
    }),
  });
  if (res.status === 409) return false;
  if (!res.ok) throw new Error(`Google insert: HTTP ${res.status} ${await res.text()}`);
  return true;
}

/** Moves an existing event. Returns false if the event does not exist. */
export async function moveEvent(
  token: string,
  calendarId: string,
  eventId: string,
  start: string,
  end: string,
) {
  const res = await fetch(`${eventUrl(calendarId, eventId)}?sendUpdates=all`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      start: { dateTime: start },
      end: { dateTime: end },
      status: 'confirmed',
    }),
  });
  if (res.status === 404) return false;
  if (!res.ok) throw new Error(`Google patch: HTTP ${res.status}`);
  return true;
}

/** Cancels the event and tells the guest. Missing or already-deleted events are fine. */
export async function cancelEvent(token: string, calendarId: string, eventId: string) {
  const res = await fetch(`${eventUrl(calendarId, eventId)}?sendUpdates=all`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.ok || res.status === 404 || res.status === 410) return;
  throw new Error(`Google delete: HTTP ${res.status}`);
}
