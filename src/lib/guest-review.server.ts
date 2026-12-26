import { getRequest, getRequestIP, useSession, setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';

export async function guestReviewSession() {
  const password = process.env['REVIEW_SESSION_SECRET'];
  if (!password) throw new Error('Não foi possível iniciar a proteção da avaliação.');
  setResponseHeader('Cache-Control', 'private, no-store');
  return useSession({ password, name: 'achei-review', maxAge: 60 * 60 * 24,
    cookie: { httpOnly: true, secure: true, sameSite: 'none', partitioned: true, path: '/' },
  });
}

export async function reviewNetworkHash() {
  // Only use Cloudflare's address header when the runtime supplies its own request metadata.
  // Never trust X-Forwarded-For or an address sent in the form. Unknown origins share a bucket.
  const request = getRequest();
  const cf = Reflect.get(request, 'cf');
  const platformAddress = cf && typeof cf === 'object' ? request.headers.get('cf-connecting-ip') : null;
  const candidate = getRequestIP({ xForwardedFor: false }) || platformAddress;
  const parsed = z.union([z.ipv4(), z.ipv6()]).safeParse(candidate);
  const origin = parsed.success ? parsed.data : 'origem-nao-identificada';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(origin));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}