import { NextResponse } from 'next/server';
import { adminAllowed, adminDenied } from './lib/admin.mjs';

export function proxy(request) {
  return adminAllowed(request.headers.get('authorization')) ? NextResponse.next() : adminDenied();
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
