import { ActionError, defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import {
  CONTACT_FROM_EMAIL,
  CONTACT_TO_EMAIL,
  RESEND_API_KEY,
  TURNSTILE_SECRET_KEY,
} from 'astro:env/server';
import { verifyTurnstile } from '../lib/server/turnstile';
import { renderNotification, sendNotification } from '../lib/server/email';

const orderTypes = ['custom-cake', 'cupcakes', 'wedding', 'other'] as const;
const orderTypeLabels: Record<(typeof orderTypes)[number], string> = {
  'custom-cake': 'Custom / celebration cake',
  cupcakes: 'Floral cupcakes',
  wedding: 'Wedding or engagement cake',
  other: 'Something else',
};

const base = {
  name: z.string().trim().min(2, 'Please tell us your name.').max(100),
  email: z.email('Please enter a valid email address.').max(200),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[\d\s()+.-]*$/, 'Please enter a valid phone number.')
    .optional(),
  message: z.string().trim().min(10, 'Please add a few more details (10+ characters).').max(4000),
  /** Honeypot: real visitors never see or fill this field. */
  company: z.string().max(200).optional(),
  /** Milliseconds since the form rendered; instant submits are bots. */
  elapsed: z.coerce.number().int().nonnegative().optional(),
  'cf-turnstile-response': z
    .string({ error: 'Please complete the spam check.' })
    .min(1, 'Please complete the spam check.'),
};

async function guard(
  input: {
    company?: string | undefined;
    elapsed?: number | undefined;
    'cf-turnstile-response': string;
  },
  request: Request,
) {
  if (input.company || (input.elapsed !== undefined && input.elapsed < 2500)) {
    // Pretend success to bots; do nothing.
    return false;
  }
  if (!TURNSTILE_SECRET_KEY || !RESEND_API_KEY || !CONTACT_TO_EMAIL || !CONTACT_FROM_EMAIL) {
    throw new ActionError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'The form is not configured yet. Please message us on Instagram instead.',
    });
  }
  let verdict;
  try {
    verdict = await verifyTurnstile(
      input['cf-turnstile-response'],
      TURNSTILE_SECRET_KEY,
      request.headers.get('CF-Connecting-IP'),
    );
  } catch (err) {
    console.error('Turnstile verification failed', err);
    throw new ActionError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'We could not verify the spam check just now. Please try again in a moment.',
    });
  }
  if (!verdict.success) {
    throw new ActionError({
      code: 'FORBIDDEN',
      message: 'The spam check failed. Please refresh and try again.',
    });
  }
  return true;
}

async function deliver(
  subject: string,
  replyTo: string,
  rows: { label: string; value: string | undefined }[],
) {
  const { html, text } = renderNotification(subject, rows);
  try {
    await sendNotification({
      apiKey: RESEND_API_KEY!,
      from: CONTACT_FROM_EMAIL!,
      to: CONTACT_TO_EMAIL!,
      replyTo,
      subject,
      html,
      text,
    });
  } catch (err) {
    console.error('Email delivery failed', err);
    throw new ActionError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        'We could not send your message just now. Please try again or message us on Instagram.',
    });
  }
}

export const server = {
  enquiry: defineAction({
    accept: 'form',
    input: z.object({
      ...base,
      orderType: z.enum(orderTypes, { message: 'Please choose an order type.' }),
      eventDate: z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a valid date.')
        .optional()
        .or(z.literal('')),
      servings: z.string().trim().max(60).optional(),
      design: z.string().trim().max(60).optional(),
    }),
    handler: async (input, context) => {
      if (!(await guard(input, context.request))) return { ok: true };
      await deliver(
        `New ${orderTypeLabels[input.orderType].toLowerCase()} enquiry from ${input.name}`,
        input.email,
        [
          { label: 'Name', value: input.name },
          { label: 'Email', value: input.email },
          { label: 'Phone', value: input.phone },
          { label: 'Order type', value: orderTypeLabels[input.orderType] },
          { label: 'Event date', value: input.eventDate || undefined },
          { label: 'Servings / quantity', value: input.servings },
          { label: 'Gallery design number(s)', value: input.design || undefined },
          { label: 'Details', value: input.message },
        ],
      );
      return { ok: true };
    },
  }),

  contact: defineAction({
    accept: 'form',
    input: z.object(base),
    handler: async (input, context) => {
      if (!(await guard(input, context.request))) return { ok: true };
      await deliver(`New website message from ${input.name}`, input.email, [
        { label: 'Name', value: input.name },
        { label: 'Email', value: input.email },
        { label: 'Phone', value: input.phone },
        { label: 'Message', value: input.message },
      ]);
      return { ok: true };
    },
  }),
};
