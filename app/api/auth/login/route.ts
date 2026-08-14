import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { verifyPassword, signJWT } from '@/lib/auth';
import { sendVerificationEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const { loginName, password } = await request.json();

    if (!loginName || !password) {
      return NextResponse.json({ error: 'Login ID and password are required' }, { status: 400 });
    }

    // 1. Fetch user by email OR registration number (V1.1 support)
    const users = await query(
      'SELECT * FROM users WHERE email = ? OR registration_number = ?',
      [loginName, loginName]
    );
    if (!users || users.length === 0) {
      return NextResponse.json({ error: 'Invalid ID or password' }, { status: 401 });
    }

    const user = users[0];

    // 2. Check if user status is restricted
    if (user.status === 'restricted') {
      return NextResponse.json(
        { error: 'Your account has been restricted. Contact library support.' },
        { status: 403 }
      );
    }

    // 3. Verify password
    const isValid = verifyPassword(password, user.password_hash);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid ID or password' }, { status: 401 });
    }

    const payload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status
    };

    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';

    // 4. Role check for 2FA requirement (Only Students require 2FA)
    if (user.role === 'student') {
      // Generate a 6-digit random code
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Save code in database (expires in 5 minutes)
      const otpExpires = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      await query(
        'UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?',
        [otp, otpExpires, user.id]
      );

      // Attempt to send physical email
      try {
        await sendVerificationEmail(user.email, user.name, otp);
      } catch (err) {
        console.error('[SMTP Log] Failed to send physical verification email:', err);
      }

      // Sign a short-lived tempToken for verification (valid for 5 minutes)
      const tempToken = await signJWT({
        ...payload,
        status: 'restricted' // set temporarily restricted until 2FA completes
      });

      // Return requires2Fa payload with tempToken and email reference
      return NextResponse.json({
        requires2Fa: true,
        tempToken,
        email: user.email
      });
    }

    // 5. Staff users (Admin & Operator) log in directly
    const token = await signJWT(payload);

    // Log the login activity
    await query(
      'INSERT INTO activity_logs (user_id, action_type, target_id, ip_address) VALUES (?, ?, ?, ?)',
      [user.id, 'login', user.id, ip]
    );

    const response = NextResponse.json({
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status
      }
    });

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 8 // 8 hours
    });

    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
