import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { verifyJWT } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

// Helper to authenticate request
async function getSessionUser(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;
  return verifyJWT(token);
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const currentUser = await getSessionUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // 1. Fetch user status from database to double-guard deactivations
    const users = await query('SELECT status, role FROM users WHERE id = ?', [currentUser.id]);
    if (!users || users.length === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }

    const user = users[0];
    if (user.status === 'restricted') {
      return NextResponse.json({ error: 'Forbidden: Account restricted' }, { status: 403 });
    }

    // 2. Fetch paper details
    const papers = await query('SELECT title, file_path, is_locked FROM papers WHERE id = ?', [id]);
    if (!papers || papers.length === 0) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    const paper = papers[0];

    // 3. Enforce file locks: Students cannot download locked files
    if (paper.is_locked && user.role === 'student') {
      return NextResponse.json(
        { error: 'Forbidden: This past paper has been locked by administration.' },
        { status: 403 }
      );
    }

    // 4. Resolve absolute path of PDF
    const absolutePath = path.join(process.cwd(), paper.file_path);
    if (!fs.existsSync(absolutePath)) {
      return NextResponse.json({ error: 'Physical file not found on storage server' }, { status: 404 });
    }

    // 5. Read physical file into memory buffer
    const fileBuffer = await fs.promises.readFile(absolutePath);

    // 6. Log the download activity (student ID, paper ID, IP)
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    await query(
      'INSERT INTO activity_logs (user_id, action_type, target_id, ip_address) VALUES (?, ?, ?, ?)',
      [currentUser.id, 'download', id, ip]
    );

    // 7. Stream file bytes as PDF attachment
    const cleanFileName = paper.title.replace(/[^a-zA-Z0-9.-]/g, '_');
    const response = new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${cleanFileName}.pdf"`,
        'Content-Length': fileBuffer.length.toString()
      }
    });

    return response;
  } catch (error) {
    console.error('Download paper error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
