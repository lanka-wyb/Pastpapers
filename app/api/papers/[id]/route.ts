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

// 1. PUT Edit paper metadata & lock status
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const currentUser = await getSessionUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (currentUser.role !== 'admin' && currentUser.role !== 'operator') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const { title, faculty, department, academicYear, semester, isLocked } = await request.json();

    if (!title || !faculty || !department || !academicYear || !semester) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Verify paper exists
    const papers = await query('SELECT id FROM papers WHERE id = ?', [id]);
    if (!papers || papers.length === 0) {
      return NextResponse.json({ error: 'Paper not found' }, { status: 404 });
    }

    const isLockedVal = isLocked === true || isLocked === 1 ? 1 : 0;

    // Update database
    await query(
      'UPDATE papers SET title = ?, faculty = ?, department = ?, academic_year = ?, semester = ?, is_locked = ? WHERE id = ?',
      [title, faculty, department, academicYear, semester, isLockedVal, id]
    );

    // Log the action
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    await query(
      'INSERT INTO activity_logs (user_id, action_type, target_id, ip_address) VALUES (?, ?, ?, ?)',
      [currentUser.id, 'edit_paper', id, ip]
    );

    return NextResponse.json({ message: 'Paper metadata updated successfully' });
  } catch (error) {
    console.error('PUT paper error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// 2. DELETE paper
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const currentUser = await getSessionUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (currentUser.role !== 'admin' && currentUser.role !== 'operator') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;

    // Fetch the file path first to delete it
    const papers = await query('SELECT file_path FROM papers WHERE id = ?', [id]);
    if (!papers || papers.length === 0) {
      return NextResponse.json({ error: 'Paper not found' }, { status: 404 });
    }

    const paper = papers[0];
    const absolutePath = path.join(process.cwd(), paper.file_path);

    // Try deleting the physical file on disk
    try {
      if (fs.existsSync(absolutePath)) {
        await fs.promises.unlink(absolutePath);
      }
    } catch (fsErr) {
      console.warn(`Could not delete file from filesystem: ${absolutePath}`, fsErr);
      // We will proceed to delete from database even if filesystem fails (e.g. file already gone)
    }

    // Delete record from DB
    await query('DELETE FROM papers WHERE id = ?', [id]);

    // Log the deletion
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    await query(
      'INSERT INTO activity_logs (user_id, action_type, target_id, ip_address) VALUES (?, ?, ?, ?)',
      [currentUser.id, 'delete_paper', id, ip]
    );

    return NextResponse.json({ message: 'Paper deleted successfully' });
  } catch (error) {
    console.error('DELETE paper error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
