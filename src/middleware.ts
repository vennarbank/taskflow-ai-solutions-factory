import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export const config = {
  matcher: ['/api/tasks/:path*'],
};

// R2: Unauthenticated requests to /api/tasks return 401
export async function middleware(req: NextRequest) {
  const token = req.cookies.get('auth_token')?.value || req.cookies.get('session_token')?.value;

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.next();
}
