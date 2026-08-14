import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyJWT } from '@/lib/auth';

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  if (!token) {
    redirect('/login');
  }

  const payload = await verifyJWT(token);

  if (!payload || payload.status === 'restricted') {
    redirect('/login');
  }

  // Redirect to respective dashboard
  if (payload.role === 'admin') {
    redirect('/admin');
  } else if (payload.role === 'operator') {
    redirect('/operator');
  } else {
    redirect('/student');
  }

  // Fallback
  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-900 text-slate-100">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-2">Redirecting...</h1>
        <p className="text-slate-400">Loading your workspace portal.</p>
      </div>
    </div>
  );
}
