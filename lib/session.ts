import { SignJWT, jwtVerify } from 'jose';

// Fetch the secret key for signing JWTs
const JWT_SECRET_STRING = process.env.JWT_SECRET || 'library-past-papers-super-secret-key-2026';
const JWT_SECRET = new TextEncoder().encode(JWT_SECRET_STRING);

export interface UserSessionPayload {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'operator' | 'student';
  status: 'active' | 'restricted';
}

/**
 * Generate a JWT session token (Edge runtime safe)
 */
export async function signJWT(payload: UserSessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(JWT_SECRET);
}

/**
 * Verify a JWT session token and return the payload (Edge runtime safe)
 */
export async function verifyJWT(token: string): Promise<UserSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as UserSessionPayload;
  } catch (e) {
    return null;
  }
}

/**
 * Generate a short-lived password reset JWT token (expires in 15 minutes)
 */
export async function signResetToken(email: string): Promise<string> {
  return new SignJWT({ email, purpose: 'reset-password' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(JWT_SECRET);
}

/**
 * Verify a password reset JWT token and return the email if valid
 */
export async function verifyResetToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    if (payload && payload.purpose === 'reset-password' && typeof payload.email === 'string') {
      return payload.email;
    }
    return null;
  } catch (e) {
    return null;
  }
}

