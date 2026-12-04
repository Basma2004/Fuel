import { NextResponse } from 'next/server';

export function GET(request: Request) {
  return NextResponse.redirect(
    new URL('/live-monitoring-dashboard/fox-logo.png', request.url),
    308
  );
}
