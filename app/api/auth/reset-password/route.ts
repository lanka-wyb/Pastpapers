import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { verifyResetToken } from '@/lib/session';
import { hashPassword } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { token, newPassword } = await request.json();

    if (!token || !newPassword) {
      return NextResponse.json({ error: 'Token and new password are required' }, { status: 400 });
    }

    // Verify token
    const email = await verifyResetToken(token);
    if (!email) {
      return NextResponse.json({ error: 'Invalid or expired reset link. Please request a new one.' }, { status: 400 });
    }

    // Hash new password
    const passwordHash = hashPassword(newPassword);

    // Update user password_hash in DB
    await query('UPDATE users SET password_hash = ? WHERE email = ?', [passwordHash, email]);

    return NextResponse.json({ message: 'Password has been reset successfully.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
