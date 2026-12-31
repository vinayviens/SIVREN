import { equal } from './orders.mjs';

export function adminAllowed(authorization) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 24 || !authorization?.startsWith('Basic ')) return false;
  return equal(authorization, `Basic ${Buffer.from(`sivren:${password}`).toString('base64')}`);
}

export function adminDenied() {
  return new Response('Admin access required.', {
    status: 401, headers: { 'WWW-Authenticate': 'Basic realm="SIVREN orders", charset="UTF-8"', 'Cache-Control': 'no-store' }
  });
}

export function nextStatus(status, method) {
  if (status === 'paid') return 'processing';
  if (status === 'processing') return method === 'pickup' ? 'ready_for_pickup' : 'shipped';
  if (['ready_for_pickup', 'shipped'].includes(status)) return 'fulfilled';
  return null;
}
