import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { verifyJWT, signJWT } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { tempToken, code } = await request.json();

    if (!tempToken || !code) {
      return NextResponse.json({ error: 'Verification token and code are required' }, { status: 400 });
    }

    // 1. Verify temporary session token
    const payload = await verifyJWT(tempToken);
    if (!payload) {
      return NextResponse.json({ error: 'Session verification expired. Please log in again.' }, { status: 401 });
    }

    // 2. Fetch latest user details from DB
    const users = await query('SELECT * FROM users WHERE id = ?', [payload.id]);
    if (!users || users.length === 0) {
      return NextResponse.json({ error: 'Student record not found.' }, { status: 401 });
    }

    const user = users[0];

    // 3. Verify OTP code match
    if (!user.otp_code || user.otp_code !== code) {
      return NextResponse.json({ error: 'Invalid verification code' }, { status: 401 });
    }

    // 4. Verify OTP code has not expired
    const expiry = new Date(user.otp_expires_at).getTime();
    if (Date.now() > expiry) {
      return NextResponse.json({ error: 'Verification code has expired' }, { status: 401 });
    }

    // 5. Success! Clear OTP fields
    await query(
      'UPDATE users SET otp_code = NULL, otp_expires_at = NULL WHERE id = ?',
      [user.id]
    );

    // 6. Sign final session JWT
    const finalPayload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status
    };

    const finalToken = await signJWT(finalPayload);

    // 7. Log activity
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    await query(
      'INSERT INTO activity_logs (user_id, action_type, target_id, ip_address) VALUES (?, ?, ?, ?)',
      [user.id, 'login', user.id, ip]
    );

    const response = NextResponse.json({
      message: 'Authentication successful',
      user: finalPayload
    });

    response.cookies.set('token', finalToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 8 // 8 hours
    });

    return response;
  } catch (error) {
    console.error('2FA verification error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
