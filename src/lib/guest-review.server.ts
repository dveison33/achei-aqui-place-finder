import { getRequestIP, useSession, setResponseHeader } from '@tanstack/react-start/server';

export async function guestReviewSession() {
  const password = process.env['REVIEW_SESSION_SECRET'];
  if (!password) throw new Error('Não foi possível iniciar a proteção da avaliação.');
  setResponseHeader('Cache-Control', 'private, no-store');
  return useSession({ password, name: 'achei-review', maxAge: 60 * 60 * 24,
    cookie: { httpOnly: true, secure: true, sameSite: 'none', partitioned: true, path: '/' },
  });
}

export async function reviewNetworkHash() {
  // Ignore client-controlled forwarding headers. Unknown origins share a conservative bucket.
  const origin = getRequestIP({ xForwardedFor: false }) || 'origem-nao-identificada';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(origin));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}