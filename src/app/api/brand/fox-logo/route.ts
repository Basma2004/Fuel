import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const LOGO_CANDIDATE_PATHS = [
  ['public', 'fox-logo.png'],
  ['public', 'live-monitoring-dashboard', 'fox-logo.png'],
  ['Live Monitoring Dashboard', 'public', 'fox-logo.png'],
];

export async function GET() {
  const cwd = process.cwd();

  for (const segments of LOGO_CANDIDATE_PATHS) {
    const filePath = path.join(cwd, ...segments);
    try {
      if (fs.existsSync(filePath)) {
        const buffer = fs.readFileSync(filePath);
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            'Content-Type': 'image/png',
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        });
      }
    } catch {
      // Try next candidate path
    }
  }

  return NextResponse.json({ error: 'Fox brand logo not found.' }, { status: 404 });
}
