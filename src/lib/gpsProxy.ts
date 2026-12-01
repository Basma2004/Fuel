import fs from 'node:fs';
import path from 'node:path';
import { NextResponse, type NextRequest } from 'next/server';

const DEFAULT_GPS_API_BASE = 'http://127.0.0.1:5024';

function readLocalServerApiKey(): string | undefined {
  if (process.env.GPS_LOCAL_API_KEY) {
    return process.env.GPS_LOCAL_API_KEY;
  }

  try {
    const envFilePath = path.join(
      process.cwd(),
      'Live Monitoring Dashboard',
      'server',
      '.env'
    );
    if (!fs.existsSync(envFilePath)) {
      return undefined;
    }
    const raw = fs.readFileSync(envFilePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      if (key === 'LOCAL_API_KEY') {
        const value = trimmed.slice(eqIdx + 1).trim();
        return value.replace(/^['"]|['"]$/g, '');
      }
    }
  } catch {
    return undefined;
  }

  return undefined;
}

export async function proxyGpsGetRequest(
  request: NextRequest,
  namespace: 'tracksolid' | 'geocode',
  pathSegments: string[]
): Promise<NextResponse> {
  const safeSegments = pathSegments.filter(Boolean);
  if (
    safeSegments.length === 0 ||
    safeSegments.some((segment) => segment === '..' || segment.includes('/') || segment.includes('\\'))
  ) {
    return NextResponse.json({ error: 'Invalid GPS API path.' }, { status: 400 });
  }

  const baseUrl = (process.env.GPS_API_BASE_URL || DEFAULT_GPS_API_BASE).replace(/\/+$/, '');
  const search = request.nextUrl.search || '';
  const targetUrl = `${baseUrl}/api/${namespace}/${safeSegments.map(encodeURIComponent).join('/')}${search}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  const apiKey = readLocalServerApiKey();
  if (apiKey) {
    headers['x-api-key'] = apiKey;
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    const contentType = upstream.headers.get('content-type') || 'application/json';
    const bodyText = await upstream.text();

    return new NextResponse(bodyText, {
      status: upstream.status,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json(
      {
        error: 'GPS telemetry gateway is not running on port 5024.',
        hint: 'Run `npm run api:live-dashboard` to enable live TrackSolid telemetry.',
      },
      { status: 503 }
    );
  }
}
