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

// 1. GET search/filter papers
export async function GET(request: NextRequest) {
  try {
    const currentUser = await getSessionUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const faculty = searchParams.get('faculty');
    const department = searchParams.get('department');
    const academicYear = searchParams.get('academicYear');
    const semester = searchParams.get('semester');
    const search = searchParams.get('search');

    // Build query dynamically
    let sql = 'SELECT id, title, faculty, department, academic_year, semester, is_locked, uploaded_by, uploaded_at FROM papers WHERE 1=1';
    const params: any[] = [];

    if (faculty) {
      sql += ' AND faculty = ?';
      params.push(faculty);
    }
    if (department) {
      sql += ' AND department = ?';
      params.push(department);
    }
    if (academicYear) {
      sql += ' AND academic_year = ?';
      params.push(academicYear);
    }
    if (semester) {
      sql += ' AND semester = ?';
      params.push(semester);
    }
    if (search) {
      sql += ' AND title LIKE ?';
      params.push(`%${search}%`);
    }

    sql += ' ORDER BY uploaded_at DESC';

    const papers = await query(sql, params);

    return NextResponse.json({ papers });
  } catch (error) {
    console.error('GET papers error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// 2. POST upload paper
export async function POST(request: NextRequest) {
  try {
    const currentUser = await getSessionUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Role check: Only admin and operator can upload
    if (currentUser.role !== 'admin' && currentUser.role !== 'operator') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const formData = await request.formData();
    const title = formData.get('title') as string;
    const faculty = formData.get('faculty') as string;
    const department = formData.get('department') as string;
    const academicYear = formData.get('academicYear') as string;
    const semester = formData.get('semester') as string;
    const isLockedStr = formData.get('isLocked') as string;
    const file = formData.get('file') as File | null;

    if (!title || !faculty || !department || !academicYear || !semester || !file) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Check file type - MUST be PDF
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Only PDF documents are allowed' }, { status: 400 });
    }

    const isLocked = isLockedStr === 'true' || isLockedStr === '1' ? 1 : 0;

    // Convert file to buffer and save to server
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const papersDir = path.join(process.cwd(), 'storage', 'papers');
    if (!fs.existsSync(papersDir)) {
      fs.mkdirSync(papersDir, { recursive: true });
    }

    // Clean file name to prevent directory traversal
    const safeFileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filePath = path.join(papersDir, safeFileName);

    await fs.promises.writeFile(filePath, buffer);

    // Relative file path stored in database
    const relativePath = `/storage/papers/${safeFileName}`;

    // Insert metadata
    const result = await query(
      'INSERT INTO papers (title, faculty, department, academic_year, semester, file_path, is_locked, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [title, faculty, department, academicYear, semester, relativePath, isLocked, currentUser.id]
    );

    const newPaperId = result.insertId;

    // Log the upload
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    await query(
      'INSERT INTO activity_logs (user_id, action_type, target_id, ip_address) VALUES (?, ?, ?, ?)',
      [currentUser.id, 'upload', newPaperId, ip]
    );

    return NextResponse.json({
      message: 'Paper uploaded successfully',
      paper: {
        id: newPaperId,
        title,
        faculty,
        department,
        academicYear,
        semester,
        isLocked: isLocked === 1
      }
    });
  } catch (error) {
    console.error('POST upload paper error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
