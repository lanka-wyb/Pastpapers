import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { verifyJWT } from '@/lib/auth';

// Helper to authenticate request
async function getSessionUser(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;
  return verifyJWT(token);
}

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getSessionUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Role check: Only Admin and Operator can generate reports
    if (currentUser.role !== 'admin' && currentUser.role !== 'operator') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate'); // YYYY-MM-DD
    const endDate = searchParams.get('endDate');     // YYYY-MM-DD
    const actionType = searchParams.get('actionType');

    let sql = `
      SELECT 
        l.id, l.user_id, l.action_type, l.target_id, l.ip_address, l.timestamp,
        u.name AS user_name, u.email AS user_email, u.role AS user_role,
        CASE 
          WHEN l.action_type IN ('download', 'upload', 'delete_paper', 'edit_paper') 
            THEN (SELECT title FROM papers WHERE id = l.target_id)
          WHEN l.action_type IN ('restrict_student', 'unrestrict_student', 'create_user', 'update_user', 'delete_user') 
            THEN (SELECT CONCAT(name, ' (', email, ')') FROM users WHERE id = l.target_id)
          ELSE NULL 
        END AS target_name
      FROM activity_logs l
      LEFT JOIN users u ON l.user_id = u.id
      WHERE 1=1
    `;
    
    const params: any[] = [];

    if (startDate) {
      sql += ' AND l.timestamp >= ?';
      // Append start of day
      params.push(`${startDate} 00:00:00`);
    }

    if (endDate) {
      sql += ' AND l.timestamp <= ?';
      // Append end of day
      params.push(`${endDate} 23:59:59`);
    }

    if (actionType && actionType !== 'all') {
      sql += ' AND l.action_type = ?';
      params.push(actionType);
    }

    // If Operator requests reports, restrict target activities to Student roles only where applicable
    if (currentUser.role === 'operator') {
      // Operators should only see student-related logs.
      // We check if the acting user is NOT an admin or operator, OR if the log doesn't involve user modification of staff.
      sql += ` AND (u.role = 'student' OR u.id IS NULL OR l.action_type IN ('login', 'download'))`;
    }

    sql += ' ORDER BY l.timestamp DESC';

    const logs = await query(sql, params);

    // Compute simple dashboard summary statistics from the queried logs
    const stats = {
      totalLogs: logs.length,
      logins: logs.filter((l: any) => l.action_type === 'login').length,
      downloads: logs.filter((l: any) => l.action_type === 'download').length,
      uploads: logs.filter((l: any) => l.action_type === 'upload').length,
      restrictions: logs.filter((l: any) => l.action_type === 'restrict_student').length
    };

    return NextResponse.json({ logs, stats });
  } catch (error) {
    console.error('GET reports error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
