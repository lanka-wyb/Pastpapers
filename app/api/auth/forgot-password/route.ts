import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { signResetToken } from '@/lib/session';
import { sendPasswordResetEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Look up user by email
    const users = await query('SELECT name, email FROM users WHERE email = ?', [email.trim()]);

    if (users && users.length > 0) {
      const user = users[0];
      const token = await signResetToken(user.email);
      
      // Construct the absolute link using the request's origin
      const origin = request.nextUrl.origin;
      const resetLink = `${origin}/reset-password?token=${encodeURIComponent(token)}`;

      // Send email
      await sendPasswordResetEmail(user.email, user.name, resetLink);
    }

    // Always return a success response to prevent email harvesting/enumeration
    return NextResponse.json({
      message: 'If the email is registered, a password reset link has been sent to it.'
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
