import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyJWT } from './lib/session';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Define route check helpers
  const isAuthApi = pathname.startsWith('/api/auth');
  const isApi = pathname.startsWith('/api');
  const isLoginPage = pathname === '/login';
  const isResetPasswordPage = pathname === '/reset-password';
  const isPublicPage = isLoginPage || isResetPasswordPage;

  // Extract session token from cookies
  const token = request.cookies.get('token')?.value;

  // Let public API auth endpoints pass through
  if (isAuthApi) {
    return NextResponse.next();
  }

  // Handle lack of token
  if (!token) {
    if (isApi) {
      return NextResponse.json({ error: 'Unauthorized: Session missing' }, { status: 401 });
    }
    // Redirect to login page if trying to access pages
    if (!isPublicPage) {
      const loginUrl = new URL('/login', request.url);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // Verify JWT
  const user = await verifyJWT(token);
  if (!user) {
    if (isApi) {
      return NextResponse.json({ error: 'Unauthorized: Invalid token' }, { status: 401 });
    }
    if (!isPublicPage) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('token');
      return response;
    }
    return NextResponse.next();
  }

  // Double-guard: If user is restricted, block them
  if (user.status === 'restricted') {
    if (isApi) {
      return NextResponse.json({ error: 'Forbidden: Account restricted' }, { status: 403 });
    }
    const response = NextResponse.redirect(new URL('/login?error=restricted', request.url));
    response.cookies.delete('token');
    return response;
  }

  // Prevent logged-in users from accessing login page; redirect to their respective portals
  if (isLoginPage) {
    if (user.role === 'admin') {
      return NextResponse.redirect(new URL('/admin', request.url));
    } else if (user.role === 'operator') {
      return NextResponse.redirect(new URL('/operator', request.url));
    } else {
      return NextResponse.redirect(new URL('/student', request.url));
    }
  }

  // Enforce role-based page routing
  if (pathname.startsWith('/admin') && user.role !== 'admin') {
    return NextResponse.redirect(new URL(user.role === 'operator' ? '/operator' : '/student', request.url));
  }

  if (pathname.startsWith('/operator') && user.role !== 'operator' && user.role !== 'admin') {
    return NextResponse.redirect(new URL('/student', request.url));
  }

  // Enforce role-based API protection
  if (isApi) {
    // 1. Logs API (Admin only)
    if (pathname.startsWith('/api/logs') && user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // 2. Reports API (Admin & Operator only)
    if (pathname.startsWith('/api/reports') && user.role !== 'admin' && user.role !== 'operator') {
      return NextResponse.json({ error: 'Forbidden: Staff access required' }, { status: 403 });
    }

    // 3. Users CRUD (Admin manages all, Operator manages students only)
    if (pathname.startsWith('/api/users')) {
      // Admin can do anything
      if (user.role === 'admin') {
        return NextResponse.next();
      }
      
      // Operator can read/write student data but not create admins/operators or edit them
      if (user.role === 'operator') {
        return NextResponse.next();
      }
      
      // Students have no business calling /api/users
      return NextResponse.json({ error: 'Forbidden: Access denied' }, { status: 403 });
    }

    // 4. Papers API write operations (Admin & Operator only)
    if (pathname.startsWith('/api/papers')) {
      const method = request.method;
      const isWriteOperation = method === 'POST' || method === 'PUT' || method === 'DELETE';
      if (isWriteOperation && user.role !== 'admin' && user.role !== 'operator') {
        return NextResponse.json({ error: 'Forbidden: Staff access required' }, { status: 403 });
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, css, pdfs, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|public|storage).*)',
  ],
};
