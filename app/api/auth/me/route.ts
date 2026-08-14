import { NextRequest, NextResponse } from 'next/server';
import { verifyJWT } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const payload = await verifyJWT(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    // Dynamic database check to verify latest user status
    const users = await query('SELECT id, name, email, role, status FROM users WHERE id = ?', [payload.id]);
    if (!users || users.length === 0) {
      return NextResponse.json({ error: 'User no longer exists' }, { status: 401 });
    }

    const user = users[0];
    if (user.status === 'restricted') {
      const response = NextResponse.json({ error: 'Account restricted' }, { status: 403 });
      response.cookies.delete('token');
      return response;
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Session retrieval error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
