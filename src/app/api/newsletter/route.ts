export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { API_URL } from '@/services/api';
import { verifyCaptcha } from '@/services/captcha';

const ALLOWED_ORIGINS = ['https://flareinitiative.org', 'https://www.flareinitiative.org'];
const ALLOWED_LOCALHOST_PORTS = ['3000', '3001', '3002', '3003', '3004', '3005'];

function isAllowed(url: string): boolean {
  if (ALLOWED_ORIGINS.some((o) => url.startsWith(o))) return true;
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'localhost' && ALLOWED_LOCALHOST_PORTS.includes(parsed.port)) return true;
  } catch {}
  return false;
}

const from = process.env.EMAIL_FROM || 'The Flare Initiative <onboarding@resend.dev>';
const to = process.env.EMAIL_TO || 'info@flareinitiative.org';

function subscriptionHtml(email: string) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: 'Fira Sans', Arial, sans-serif; line-height: 1.6; color: #181818; margin: 0; padding: 0; background: #f8f7f5; }
    .container { max-width: 560px; margin: 0 auto; }
    .header { background: #181818; padding: 36px 28px; text-align: center; }
    .header h1 { margin: 0; font-size: 22px; color: #ffffff; font-weight: 700; letter-spacing: 1px; }
    .header .tagline { color: #FAB571; font-size: 13px; margin-top: 6px; text-transform: uppercase; letter-spacing: 2px; font-weight: 600; }
    .content { background: #ffffff; padding: 36px 28px; }
    .field { margin-bottom: 24px; }
    .field-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 700; color: #415b8a; display: block; margin-bottom: 6px; }
    .field-value { font-size: 15px; color: #181818; padding: 8px 0; border-bottom: 1px solid rgba(24,24,24,0.08); }
    .field-value a { color: #415b8a; text-decoration: underline; }
    .footer { background: #181818; padding: 24px 28px; text-align: center; }
    .footer p { color: rgba(255,255,255,0.5); font-size: 12px; margin: 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>THE FLARE INITIATIVE</h1>
      <p class="tagline">New Newsletter Subscription</p>
    </div>
    <div class="content">
      <div class="field">
        <span class="field-label">Email</span>
        <div class="field-value"><a href="mailto:${email}">${email}</a></div>
      </div>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} The Flare Initiative. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;
}

export async function POST(request: Request) {
  try {
    const origin = request.headers.get('origin');
    const referer = request.headers.get('referer');

    console.log(`[Newsletter] Request received — origin=${origin} referer=${referer}`);

    if (origin && !isAllowed(origin)) {
      console.log(`[Newsletter] Forbidden — origin="${origin}" not allowed`);
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (referer && !isAllowed(referer)) {
      console.log(`[Newsletter] Forbidden — referer="${referer}" not allowed`);
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const data = await request.json();

    if (data.website) {
      console.log(`[Newsletter] Spam detected (honeypot) — website="${data.website}"`);
      return NextResponse.json({ error: 'Spam detected' }, { status: 400 });
    }

    if (data.timestamp && Date.now() - Number(data.timestamp) < 3000) {
      console.log(`[Newsletter] Spam detected (timestamp) — age=${Date.now() - Number(data.timestamp)}ms`);
      return NextResponse.json({ error: 'Spam detected' }, { status: 400 });
    }

    if (!verifyCaptcha(data.captcha)) {
      console.log(`[Newsletter] Captcha validation failed`);
      return NextResponse.json({ error: 'Captcha validation failed' }, { status: 400 });
    }

    const email = (data.email || '').trim().slice(0, 320);

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const internalKey = process.env.API_INTERNAL_KEY;
    if (!internalKey) {
      console.error('[Newsletter] API_INTERNAL_KEY is missing');
      return NextResponse.json(
        { error: 'Subscription service configuration error' },
        { status: 500 }
      );
    }

    try {
      const subscribeResponse = await fetch(`${API_URL}/api/subscribers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-key': internalKey,
        },
        body: JSON.stringify({ email }),
      });

      if (!subscribeResponse.ok) {
        const detail = await subscribeResponse.text().catch(() => '');
        console.error(`[Newsletter] API error (${subscribeResponse.status}):`, detail);
        return NextResponse.json(
          { error: 'Failed to save subscription' },
          { status: 500 }
        );
      }
    } catch (apiError) {
      console.error('[Newsletter] API request failed:', apiError);
      return NextResponse.json(
        { error: 'Failed to save subscription' },
        { status: 500 }
      );
    }

    if (!process.env.RESEND_API_KEY) {
      console.error('RESEND_API_KEY is missing');
      return NextResponse.json(
        { error: 'Email service configuration error' },
        { status: 500 }
      );
    }

    const resend = new Resend(process.env.RESEND_API_KEY);

    const { error } = await resend.emails.send({
      from,
      to,
      subject: `New newsletter subscription - The Flare Initiative`,
      replyTo: email,
      html: subscriptionHtml(email),
    });

    if (error) {
      console.error('Resend notification error:', error);
      return NextResponse.json(
        { error: 'Failed to send notification' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Server error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
