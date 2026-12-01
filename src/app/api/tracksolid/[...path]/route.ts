import type { NextRequest } from 'next/server';
import { proxyGpsGetRequest } from '@/lib/gpsProxy';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: { path: string[] } }
) {
  return proxyGpsGetRequest(request, 'tracksolid', context.params.path ?? []);
}
