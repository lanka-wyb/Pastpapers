import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { hashPassword, verifyJWT } from '@/lib/auth';

// Helper to authenticate request
async function getSessionUser(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;
  return verifyJWT(token);
}

// 1. GET Users list
export async function GET(request: NextRequest) {
  try {
    const currentUser = await getSessionUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let users;
    if (currentUser.role === 'admin') {
      // Admins get everything
      users = await query(
        'SELECT id, name, email, registration_number, role, status, created_at FROM users ORDER BY created_at DESC'
      );
    } else if (currentUser.role === 'operator') {
      // Operators only see students
      users = await query(
        "SELECT id, name, email, registration_number, role, status, created_at FROM users WHERE role = 'student' ORDER BY created_at DESC"
      );
    } else {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ users });
  } catch (error) {
    console.error('GET Users error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// 2. POST Create User
export async function POST(request: NextRequest) {
  try {
    const currentUser = await getSessionUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, email, registrationNumber, password, role } = await request.json();

    if (!name || !email || !password || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Role check: Operators can only create student accounts
    if (currentUser.role === 'operator' && role !== 'student') {
      return NextResponse.json({ error: 'Forbidden: Operators can only create student accounts' }, { status: 403 });
    }

    // For students, registration number is required (V1.1 check)
    if (role === 'student' && !registrationNumber) {
      return NextResponse.json({ error: 'Registration number is required for students' }, { status: 400 });
    }

    // Check if email already exists
    const existingEmail = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingEmail && existingEmail.length > 0) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    // Check if registration number already exists
    if (registrationNumber) {
      const existingReg = await query('SELECT id FROM users WHERE registration_number = ?', [registrationNumber]);
      if (existingReg && existingReg.length > 0) {
        return NextResponse.json({ error: 'Registration number already in use' }, { status: 400 });
      }
    }

    const passwordHash = hashPassword(password);
    const finalRegNum = role === 'student' ? registrationNumber : null;

    // Insert user
    const result = await query(
      'INSERT INTO users (name, email, registration_number, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, finalRegNum, passwordHash, role, 'active']
    );

    const newUserId = result.insertId;

    // Log the creation
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    await query(
      'INSERT INTO activity_logs (user_id, action_type, target_id, ip_address) VALUES (?, ?, ?, ?)',
      [currentUser.id, 'create_user', newUserId, ip]
    );

    return NextResponse.json({
      message: 'User created successfully',
      user: { id: newUserId, name, email, registrationNumber: finalRegNum, role, status: 'active' }
    });
  } catch (error) {
    console.error('POST Create User error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// 3. PUT Update User
export async function PUT(request: NextRequest) {
  try {
    const currentUser = await getSessionUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, name, email, registrationNumber, role, status, password } = await request.json();

    if (!id || !name || !email || !role || !status) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Fetch existing user to check role before editing
    const existingUsers = await query('SELECT role, status FROM users WHERE id = ?', [id]);
    if (!existingUsers || existingUsers.length === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const targetUser = existingUsers[0];

    // Operators cannot modify admins or other operators
    if (currentUser.role === 'operator' && targetUser.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden: Operators can only manage student accounts' }, { status: 403 });
    }
    if (currentUser.role === 'operator' && role !== 'student') {
      return NextResponse.json({ error: 'Forbidden: Cannot change user role to staff' }, { status: 403 });
    }

    // Students must have a registration number
    if (role === 'student' && !registrationNumber) {
      return NextResponse.json({ error: 'Registration number is required for students' }, { status: 400 });
    }

    // Check if new email conflicts with another user
    const emailConflict = await query('SELECT id FROM users WHERE email = ? AND id != ?', [email, id]);
    if (emailConflict && emailConflict.length > 0) {
      return NextResponse.json({ error: 'Email already in use by another user' }, { status: 400 });
    }

    // Check if registration number conflicts
    if (role === 'student' && registrationNumber) {
      const regConflict = await query('SELECT id FROM users WHERE registration_number = ? AND id != ?', [
        registrationNumber,
        id
      ]);
      if (regConflict && regConflict.length > 0) {
        return NextResponse.json({ error: 'Registration number already in use by another student' }, { status: 400 });
      }
    }

    const finalRegNum = role === 'student' ? registrationNumber : null;

    // Update DB
    if (password && password.trim()) {
      const passwordHash = hashPassword(password);
      await query(
        'UPDATE users SET name = ?, email = ?, registration_number = ?, role = ?, status = ?, password_hash = ? WHERE id = ?',
        [name, email, finalRegNum, role, status, passwordHash, id]
      );
    } else {
      await query(
        'UPDATE users SET name = ?, email = ?, registration_number = ?, role = ?, status = ? WHERE id = ?',
        [name, email, finalRegNum, role, status, id]
      );
    }

    // Determine specific activity type for logging
    let actionType = 'update_user';
    if (targetUser.status !== status) {
      actionType = status === 'restricted' ? 'restrict_student' : 'unrestrict_student';
    }

    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    await query(
      'INSERT INTO activity_logs (user_id, action_type, target_id, ip_address) VALUES (?, ?, ?, ?)',
      [currentUser.id, actionType, id, ip]
    );

    return NextResponse.json({ message: 'User updated successfully' });
  } catch (error) {
    console.error('PUT Update User error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// 4. DELETE User
export async function DELETE(request: NextRequest) {
  try {
    const currentUser = await getSessionUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Fetch existing user role
    const existingUsers = await query('SELECT role FROM users WHERE id = ?', [id]);
    if (!existingUsers || existingUsers.length === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const targetUser = existingUsers[0];

    // Operators can only delete students
    if (currentUser.role === 'operator' && targetUser.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden: Operators can only delete student accounts' }, { status: 403 });
    }

    // Delete user
    await query('DELETE FROM users WHERE id = ?', [id]);

    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    await query(
      'INSERT INTO activity_logs (user_id, action_type, target_id, ip_address) VALUES (?, ?, ?, ?)',
      [currentUser.id, 'delete_user', id, ip]
    );

    return NextResponse.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('DELETE User error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
